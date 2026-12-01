// Tests the server-side search module (supabase/functions/_shared/places.ts), which is dependency-free on purpose.
import { describe, expect, it, vi } from 'vitest'
import {
  DECK_SIZE, buildUrl, parseFeatures, pickDeck, placeToRow, searchNearby, type Place,
} from '../../supabase/functions/_shared/places'

const features = [
  { properties: { place_id: 'a1', name: 'Nasi Kandar Ibrahim', lat: 4.59, lon: 101.08, address_line2: '12 Jalan Raja, Ipoh', categories: ['catering.restaurant'], catering: { cuisine: 'malay;indian_curry;extra' } } },
  { properties: { place_id: 'b2', name: 'Burger X', lat: 4.6, lon: 101.1, categories: ['catering.fast_food'] } },
  { properties: { place_id: 'c3', lat: 1, lon: 1 } }, // no name: dropped
  { properties: { place_id: 'a1', name: 'dup', lat: 1, lon: 1 } }, // duplicate id: dropped
]

const place = (i: number): Place => ({ id: `p${i}`, name: `P${i}`, cuisine: null, address: null, lat: 0, lng: 0 })
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('parseFeatures', () => {
  it('keeps named places, labels cuisine and address, and drops duplicates', () => {
    const out = parseFeatures(features)
    expect(out.map((p) => p.id)).toEqual(['a1', 'b2'])
    expect(out[0]).toMatchObject({ name: 'Nasi Kandar Ibrahim', cuisine: 'Malay · Indian curry', address: '12 Jalan Raja, Ipoh', lat: 4.59, lng: 101.08 })
    expect(out[1]).toMatchObject({ cuisine: 'Fast food', address: null })
  })
})

describe('pickDeck', () => {
  it('caps the deck at DECK_SIZE', () => {
    expect(pickDeck(Array.from({ length: 80 }, (_, i) => place(i)))).toHaveLength(DECK_SIZE)
  })
})

describe('buildUrl', () => {
  it('searches restaurants and fast food in a circle (lon,lat order) around the point', () => {
    const url = decodeURIComponent(buildUrl('KEY', 4.59, 101.08, 3000))
    expect(url).toContain('categories=catering.restaurant,catering.fast_food')
    expect(url).toContain('filter=circle:101.08,4.59,3000')
    expect(url).toContain('apiKey=KEY')
  })
})

describe('placeToRow', () => {
  it('builds a keyless Google Maps link and staggers created_at', () => {
    const a = placeToRow(place(1), 'ABC234', 0)
    const b = placeToRow(place(2), 'ABC234', 5)
    expect(a.maps_uri).toContain('google.com/maps/search')
    expect(new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).toBeGreaterThanOrEqual(4)
  })
})

describe('searchNearby', () => {
  const call = (fetchFn: unknown) => searchNearby('KEY', 0, 0, 1000, fetchFn as typeof fetch)

  it('returns parsed places on success', async () => {
    expect(await call(vi.fn().mockResolvedValue(json({ features })))).toHaveLength(2)
  })

  it('maps provider failures to denied / quota / error', async () => {
    await expect(call(vi.fn().mockResolvedValue(json({}, 401)))).rejects.toMatchObject({ kind: 'denied' })
    await expect(call(vi.fn().mockResolvedValue(json({}, 429)))).rejects.toMatchObject({ kind: 'quota' })
    await expect(call(vi.fn().mockResolvedValue(json({}, 500)))).rejects.toMatchObject({ kind: 'error' })
    await expect(call(vi.fn().mockRejectedValue(new Error('offline')))).rejects.toMatchObject({ kind: 'error' })
  })
})
