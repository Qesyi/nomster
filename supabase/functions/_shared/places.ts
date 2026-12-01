/**
 * Restaurant search via Geoapify's Places API (https://www.geoapify.com): free plan, no card, built on
 * OpenStreetMap data (© OpenStreetMap contributors; "Powered by Geoapify"). There are no ratings or photos,
 * so a deck is a random sample of named restaurants and fast-food places around the room's location.
 *
 * This file has no Deno or Supabase imports on purpose, so the Vitest suite can test it directly.
 * (I first tried the public Overpass servers; they answered with HTTP 406 / "too busy" even from a normal browser.)
 */

export const DECK_SIZE = 25
const FETCH_LIMIT = 100 // candidates pulled before sampling DECK_SIZE of them

export type PlacesFailure = 'denied' | 'quota' | 'error'
export class PlacesError extends Error {
  readonly kind: PlacesFailure
  constructor(kind: PlacesFailure) {
    super(`places ${kind}`)
    this.kind = kind
  }
}

export interface Place {
  id: string
  name: string
  cuisine: string | null
  address: string | null
  lat: number
  lng: number
}

/** Uniform shuffle using crypto randomness (Fisher-Yates). */
export function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A random deck of at most DECK_SIZE places. */
export function pickDeck(places: Place[]): Place[] {
  return shuffle(places).slice(0, DECK_SIZE)
}

/** A random starting radius (1.5 to 4.5 km) so two rooms at the same spot don't get the same places. */
export function randomRadiusM(): number {
  return 1500 + (crypto.getRandomValues(new Uint32Array(1))[0] % 7) * 500
}

const titleCase = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

export function cuisineLabel(raw: unknown, fastFood: boolean): string | null {
  if (typeof raw === 'string') {
    const parts = raw.split(';').map((c) => c.trim()).filter(Boolean).slice(0, 2)
    if (parts.length) return parts.map(titleCase).join(' · ')
  }
  return fastFood ? 'Fast food' : null
}

interface GeoapifyFeature {
  properties?: {
    place_id?: string
    name?: string
    lat?: number
    lon?: number
    address_line2?: string
    categories?: string[]
    catering?: { cuisine?: string }
    datasource?: { raw?: { cuisine?: string } }
  }
}

export function parseFeatures(features: GeoapifyFeature[]): Place[] {
  const seen = new Set<string>()
  const out: Place[] = []
  for (const f of features) {
    const p = f.properties
    const name = p?.name?.trim()
    if (!p || !name || !p.place_id || typeof p.lat !== 'number' || typeof p.lon !== 'number') continue
    if (seen.has(p.place_id)) continue
    seen.add(p.place_id)
    out.push({
      id: p.place_id,
      name: name.slice(0, 120),
      cuisine: cuisineLabel(p.catering?.cuisine ?? p.datasource?.raw?.cuisine, !!p.categories?.includes('catering.fast_food')),
      address: p.address_line2?.trim().slice(0, 160) || null,
      lat: p.lat,
      lng: p.lon,
    })
  }
  return out
}

export function buildUrl(key: string, lat: number, lng: number, radiusM: number): string {
  const q = new URLSearchParams({
    categories: 'catering.restaurant,catering.fast_food',
    filter: `circle:${lng},${lat},${Math.round(radiusM)}`,
    bias: `proximity:${lng},${lat}`,
    limit: String(FETCH_LIMIT),
    apiKey: key,
  })
  return `https://api.geoapify.com/v2/places?${q}`
}

export async function searchNearby(
  key: string,
  lat: number,
  lng: number,
  radiusM: number,
  fetchFn: typeof fetch = (...a) => fetch(...a),
): Promise<Place[]> {
  let res: Response
  try {
    res = await fetchFn(buildUrl(key, lat, lng, radiusM), { signal: AbortSignal.timeout(12_000) })
  } catch {
    throw new PlacesError('error')
  }
  if (res.status === 401 || res.status === 403) throw new PlacesError('denied')
  if (res.status === 429) throw new PlacesError('quota')
  if (!res.ok) throw new PlacesError('error')
  try {
    const data = (await res.json()) as { features?: GeoapifyFeature[] }
    return parseFeatures(data.features ?? [])
  } catch {
    throw new PlacesError('error')
  }
}

/**
 * `index` staggers created_at by a millisecond per row: the client orders the deck by created_at,
 * and a bulk insert would otherwise give every row the same timestamp (then it falls back to A-Z).
 */
export function placeToRow(p: Place, roomCode: string, index: number) {
  return {
    created_at: new Date(Date.now() + index).toISOString(),
    room_code: roomCode,
    place_id: p.id,
    name: p.name,
    cuisine: p.cuisine,
    rating: null,
    price_level: null,
    address: p.address ?? '',
    // A plain Google Maps search link (no API key involved): name + coordinates finds the place.
    maps_uri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name} ${p.lat},${p.lng}`)}`,
    photo_name: null,
  }
}
