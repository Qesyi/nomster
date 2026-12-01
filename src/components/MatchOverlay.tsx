import { useEffect, useRef } from 'react'
import { mapsHref } from '../lib/links'
import type { Restaurant } from '../lib/types'

export function MatchOverlay({ restaurant, onClose }: { restaurant: Restaurant; onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    button.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="match-overlay" role="dialog" aria-modal="true" aria-labelledby="match-title">
      <div className="match-card">
        <p className="match-kicker">You both said yes</p>
        <h2 id="match-title">It&rsquo;s a match.</h2>
        <p className="match-name">{restaurant.name}</p>
        <p className="muted">{restaurant.address}</p>
        <p><a href={mapsHref(restaurant)} target="_blank" rel="noopener noreferrer">Open in Google Maps &rsaquo;</a></p>
        <button ref={button} onClick={onClose} className="match-close">Keep swiping</button>
      </div>
    </div>
  )
}
