import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { backend } from '../lib/backend'
import { buildQueue, mergeRestaurants, newMatches, omitKey, popHistory, pushHistory } from '../lib/deck'
import { toAppError, type AppError } from '../lib/errors'
import { reportError } from '../lib/monitoring'
import type { Restaurant, VoteMap } from '../lib/types'

export type Connection = 'live' | 'reconnecting'

interface Options {
  code: string
  nickname: string
  userId: string
  onError: (e: AppError) => void
}

/**
 * All state for one room. Swipes are optimistic: the card advances immediately and the write
 * happens in the background (v1 waited for the network on every swipe), rolling back on failure.
 */
export function useRoom({ code, nickname, userId, onError }: Options) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadError, setLoadError] = useState<AppError | null>(null)
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [myVotes, setMyVotes] = useState<VoteMap>({})
  const [matches, setMatches] = useState<Restaurant[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [others, setOthers] = useState<string[]>([])
  const [connection, setConnection] = useState<Connection>('reconnecting')
  const [fresh, setFresh] = useState<Restaurant | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)

  const pending = useRef(new Set<string>())
  const announced = useRef(new Set<string>())
  const initialised = useRef(false)
  const onErrorRef = useRef(onError)
  useEffect(() => {
    onErrorRef.current = onError
  })

  const applyMatches = useCallback((list: Restaurant[]) => {
    setMatches(list)
    const unseen = newMatches(list, announced.current)
    unseen.forEach((m) => announced.current.add(m.id))
    // On first load, existing matches are history, not news.
    if (initialised.current && unseen.length) setFresh(unseen[0])
  }, [])

  const refreshMatches = useCallback(async () => {
    try {
      applyMatches(await backend.fetchMatches(code))
    } catch (e) {
      reportError(e, { where: 'refreshMatches' })
    }
  }, [code, applyMatches])

  const sync = useCallback(async () => {
    try {
      const s = await backend.loadRoomState(code, userId)
      setRestaurants((cur) => mergeRestaurants(s.restaurants, cur))
      // keep optimistic votes that haven't landed yet
      setMyVotes((prev) => {
        const keep = Object.fromEntries(Object.entries(prev).filter(([id]) => pending.current.has(id)))
        return { ...s.myVotes, ...keep }
      })
      applyMatches(s.matches)
      initialised.current = true
      setStatus('ready')
    } catch (e) {
      const err = toAppError(e)
      reportError(e, { where: 'sync' })
      if (!initialised.current) {
        setLoadError(err)
        setStatus('error')
      }
    }
  }, [code, userId, applyMatches])

  useEffect(() => {
    let matchTimer: ReturnType<typeof setTimeout> | undefined
    const scheduleMatches = () => {
      clearTimeout(matchTimer)
      matchTimer = setTimeout(() => void refreshMatches(), 150)
    }

    const unsubscribe = backend.subscribe(code, userId, nickname, {
      onVotes: scheduleMatches,
      onRestaurant: (r) => setRestaurants((cur) => mergeRestaurants(cur, [r])),
      onPresence: setOthers,
      onStatus: (status) => {
        setConnection(status)
        if (status === 'live') void sync() // catch up on anything missed while disconnected
      },
    })

    // Phones sleep; re-sync when the tab becomes visible again.
    const onVisible = () => document.visibilityState === 'visible' && void sync()
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      clearTimeout(matchTimer)
      document.removeEventListener('visibilitychange', onVisible)
      unsubscribe()
    }
  }, [code, userId, nickname, sync, refreshMatches])

  const queue = useMemo(() => buildQueue(restaurants, myVotes), [restaurants, myVotes])

  const vote = useCallback(
    async (restaurantId: string, yes: boolean) => {
      pending.current.add(restaurantId)
      setMyVotes((v) => ({ ...v, [restaurantId]: yes }))
      setHistory((h) => pushHistory(h, restaurantId))
      try {
        await backend.castVote(code, restaurantId, userId, yes)
        if (yes) await refreshMatches()
      } catch (e) {
        setMyVotes((v) => omitKey(v, restaurantId))
        setHistory((h) => h.filter((id) => id !== restaurantId))
        onErrorRef.current(toAppError(e))
      } finally {
        pending.current.delete(restaurantId)
      }
    },
    [code, userId, refreshMatches],
  )

  const undo = useCallback(async () => {
    const { id, rest } = popHistory(history)
    if (!id) return
    const previous = myVotes[id]
    setHistory(rest)
    setMyVotes((v) => omitKey(v, id))
    try {
      await backend.deleteVote(id, userId)
      await refreshMatches()
    } catch (e) {
      setMyVotes((v) => ({ ...v, [id]: previous }))
      setHistory((h) => pushHistory(h, id))
      onErrorRef.current(toAppError(e))
    }
  }, [history, myVotes, userId, refreshMatches])

  const loadMore = useCallback(async () => {
    setLoadingMore(true)
    try {
      const added = await backend.requestMoreRestaurants(code)
      await sync()
      return added
    } catch (e) {
      onErrorRef.current(toAppError(e))
      return 0
    } finally {
      setLoadingMore(false)
    }
  }, [code, sync])

  return {
    status,
    loadError,
    retry: sync,
    restaurants,
    queue,
    matches,
    others,
    connection,
    canUndo: history.length > 0,
    fresh,
    dismissFresh: useCallback(() => setFresh(null), []),
    vote,
    undo,
    loadMore,
    loadingMore,
  }
}
