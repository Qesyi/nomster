import { HttpError } from './cors.ts'
import { PlacesError, searchNearby, type Place } from './places.ts'

/** Runs the Geoapify search with the secret key and turns provider failures into friendly HTTP errors. */
export async function searchOrThrow(lat: number, lng: number, radiusM: number): Promise<Place[]> {
  const key = Deno.env.get('GEOAPIFY_API_KEY')
  if (!key) throw new HttpError(500, 'Search key not configured', 'misconfigured')
  try {
    return await searchNearby(key, lat, lng, radiusM)
  } catch (e) {
    if (e instanceof PlacesError) {
      if (e.kind === 'denied') throw new HttpError(502, 'Search provider rejected the key', 'places_denied')
      if (e.kind === 'quota') throw new HttpError(503, 'Search provider quota reached', 'places_quota')
      throw new HttpError(502, 'Search provider error', 'places_error')
    }
    throw e
  }
}
