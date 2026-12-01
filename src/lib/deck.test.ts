import { describe, expect, it } from 'vitest'
import { buildQueue, mergeRestaurants, newMatches, omitKey, popHistory, pushHistory } from './deck'
import type { Restaurant } from './types'

const r = (id: string): Restaurant => ({
  id, room_code: 'ABC234', place_id: `p-${id}`, name: id, cuisine: null, rating: null, price_level: null,
  address: null, maps_uri: null, photo_name: null,
})

describe('buildQueue', () => {
  it('keeps order and drops swiped cards', () => {
    expect(buildQueue([r('a'), r('b'), r('c')], { b: false }).map((x) => x.id)).toEqual(['a', 'c'])
  })
  it('returns everything when nothing is voted', () => {
    expect(buildQueue([r('a'), r('b')], {})).toHaveLength(2)
  })
  it('treats a "no" vote as swiped too', () => {
    expect(buildQueue([r('a')], { a: false })).toEqual([])
  })
})

describe('history', () => {
  it('pops the most recent swipe', () => {
    const h = pushHistory(pushHistory([], 'a'), 'b')
    expect(popHistory(h)).toEqual({ id: 'b', rest: ['a'] })
  })
  it('handles empty history', () => {
    expect(popHistory([])).toEqual({ id: null, rest: [] })
  })
  it('caps history length', () => {
    let h: string[] = []
    for (let i = 0; i < 25; i++) h = pushHistory(h, String(i))
    expect(h).toHaveLength(10)
    expect(h[h.length - 1]).toBe('24')
  })
  it('does not duplicate an id that is re-swiped', () => {
    expect(pushHistory(['a', 'b'], 'a')).toEqual(['b', 'a'])
  })
})

describe('mergeRestaurants', () => {
  it('ignores duplicates delivered by realtime', () => {
    const cur = [r('a')]
    expect(mergeRestaurants(cur, [r('a'), r('b')]).map((x) => x.id)).toEqual(['a', 'b'])
  })
  it('returns the same array when nothing is new', () => {
    const cur = [r('a')]
    expect(mergeRestaurants(cur, [r('a')])).toBe(cur)
  })
})

describe('newMatches / omitKey', () => {
  it('only reports unannounced matches', () => {
    expect(newMatches([r('a'), r('b')], new Set(['a'])).map((x) => x.id)).toEqual(['b'])
  })
  it('omitKey does not mutate', () => {
    const v = { a: true, b: false }
    expect(omitKey(v, 'a')).toEqual({ b: false })
    expect(v).toEqual({ a: true, b: false })
  })
})
