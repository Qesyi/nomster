import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import type { Restaurant } from '../lib/types'
import { CardContent } from './RestaurantCard'

type Dir = 1 | -1
const SWIPE_POWER = 110

interface CardProps {
  restaurant: Restaurant
  dir: Dir
  reduce: boolean
  onSwipe: (yes: boolean) => void
}

function SwipeCard({ restaurant, dir, reduce, onSwipe }: CardProps) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], reduce ? [0, 0] : [-12, 12])
  const yesOpacity = useTransform(x, [20, 100], [0, 1])
  const noOpacity = useTransform(x, [-100, -20], [1, 0])
  const rating = restaurant.rating != null ? `, rated ${restaurant.rating}` : ''

  return (
    <motion.div
      className="rcard"
      role="group"
      aria-roledescription="restaurant card"
      aria-label={`${restaurant.name}${rating}`}
      style={{ x, rotate }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={(_, info) => {
        const power = info.offset.x + info.velocity.x * 0.2
        if (Math.abs(power) > SWIPE_POWER) onSwipe(power > 0)
      }}
      initial={{ scale: 0.95, opacity: 0.9 }}
      animate={{ scale: 1, opacity: 1 }}
      custom={dir}
      exit={{
        x: dir * (reduce ? 0 : 520),
        rotate: reduce ? 0 : dir * 18,
        opacity: 0,
        transition: { duration: reduce ? 0.12 : 0.22 },
      }}
    >
      <CardContent restaurant={restaurant} />
      <motion.div className="stamp like" style={{ opacity: yesOpacity }} aria-hidden="true">Yes</motion.div>
      <motion.div className="stamp nope" style={{ opacity: noOpacity }} aria-hidden="true">No</motion.div>
    </motion.div>
  )
}

interface Props {
  queue: Restaurant[]
  canUndo: boolean
  keyboard: boolean
  loadingMore: boolean
  onVote: (id: string, yes: boolean) => void
  onUndo: () => void
  onLoadMore: () => void
}

export function SwipeDeck({ queue, canUndo, keyboard, loadingMore, onVote, onUndo, onLoadMore }: Props) {
  const reduce = !!useReducedMotion()
  const [dir, setDir] = useState<Dir>(1)
  const top = queue[0]
  const next = queue[1]

  const swipe = useCallback(
    (yes: boolean) => {
      if (!top) return
      setDir(yes ? 1 : -1)
      onVote(top.id, yes)
    },
    [top, onVote],
  )

  useEffect(() => {
    if (!keyboard) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return
      if (e.key === 'ArrowRight') swipe(true)
      else if (e.key === 'ArrowLeft') swipe(false)
      else if (e.key === 'z' || e.key === 'Backspace') onUndo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keyboard, swipe, onUndo])

  return (
    <>
      <div className="deck">
        {next && (
          <div className="rcard behind" aria-hidden="true">
            <CardContent restaurant={next} />
          </div>
        )}
        <AnimatePresence initial={false} custom={dir}>
          {top && <SwipeCard key={top.id} restaurant={top} dir={dir} reduce={reduce} onSwipe={swipe} />}
        </AnimatePresence>
        {!top && (
          <div className="empty">
            That&rsquo;s everyone nearby. Check &ldquo;Matches&rdquo; for anything you both liked.
            <br /><br />
            <button className="secondary small" onClick={onLoadMore} disabled={loadingMore}>
              {loadingMore ? 'Searching wider…' : 'Search a wider area'}
            </button>
          </div>
        )}
        <div className="sr-only" aria-live="polite">{top ? `Now showing ${top.name}` : 'No more restaurants'}</div>
      </div>
      <div className="deck-actions">
        <button id="undo-btn" className="icon secondary" onClick={onUndo} disabled={!canUndo} aria-label="Undo last swipe" aria-keyshortcuts="Z">↺</button>
        <button className="icon secondary" onClick={() => swipe(false)} disabled={!top} aria-label="Pass" aria-keyshortcuts="ArrowLeft">✕</button>
        <button className="icon" onClick={() => swipe(true)} disabled={!top} aria-label="Like" aria-keyshortcuts="ArrowRight">♥</button>
      </div>
    </>
  )
}
