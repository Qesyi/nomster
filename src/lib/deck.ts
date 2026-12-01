import type { Restaurant, VoteMap } from './types'

const MAX_HISTORY = 10

/** Cards this user hasn't swiped yet, in the room's stable order. */
export function buildQueue(restaurants: Restaurant[], votes: VoteMap): Restaurant[] {
  return restaurants.filter((r) => !(r.id in votes))
}

export function pushHistory(history: string[], id: string): string[] {
  return [...history.filter((h) => h !== id), id].slice(-MAX_HISTORY)
}

export function popHistory(history: string[]): { id: string | null; rest: string[] } {
  if (!history.length) return { id: null, rest: history }
  return { id: history[history.length - 1], rest: history.slice(0, -1) }
}

/** Adds restaurants, ignoring any already present (realtime can deliver duplicates). */
export function mergeRestaurants(current: Restaurant[], incoming: Restaurant[]): Restaurant[] {
  const seen = new Set(current.map((r) => r.id))
  const fresh = incoming.filter((r) => !seen.has(r.id))
  return fresh.length ? [...current, ...fresh] : current
}

/** Matches the user hasn't been told about yet. */
export function newMatches(matches: Restaurant[], announced: ReadonlySet<string>): Restaurant[] {
  return matches.filter((m) => !announced.has(m.id))
}

export function omitKey(votes: VoteMap, id: string): VoteMap {
  const next = { ...votes }
  delete next[id]
  return next
}
