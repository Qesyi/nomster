import type { Restaurant } from './types'

/** The stored link if there is one, otherwise a Google Maps search for the name and address (needs no API key). */
export function mapsHref(r: Pick<Restaurant, 'maps_uri' | 'name' | 'address'>): string {
  if (r.maps_uri) return r.maps_uri
  const query = [r.name, r.address].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

export function roomLink(code: string, origin: string = location.origin): string {
  return `${origin}/?room=${code}`
}
