import { priceLabel } from '../lib/constants'
import type { Restaurant } from '../lib/types'

/** Stable 0-359 hue from a string, so each restaurant gets its own colour. */
function hueOf(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h % 360
}

export function CardContent({ restaurant: r }: { restaurant: Restaurant }) {
  const price = priceLabel(r.price_level)
  const initial = Array.from(r.name.trim())[0]?.toUpperCase() ?? ''
  return (
    <>
      <div className="noimg-fill" style={{ ['--hue' as string]: hueOf(r.name) }} aria-hidden="true" />
      <div className="monogram" aria-hidden="true">{initial}</div>
      <div className="body">
        <h3>{r.name}</h3>
        <div className="meta">
          {r.cuisine && <span className="badge">{r.cuisine}</span>}
          {r.rating != null && <span className="badge">★ {r.rating}</span>}
          {price && <span className="badge">{price}</span>}
        </div>
        {r.address && <p className="addr">{r.address}</p>}
      </div>
    </>
  )
}
