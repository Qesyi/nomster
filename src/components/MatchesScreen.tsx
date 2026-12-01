import type { Restaurant } from '../lib/types'
import { mapsHref } from '../lib/links'

interface Props {
  matches: Restaurant[]
  onBack: () => void
}

export function MatchesScreen({ matches, onBack }: Props) {
  return (
    <div className="screen">
      <div className="room-header">
        <h1>Matches</h1>
        <button className="secondary small" onClick={onBack}>Back to swiping</button>
      </div>
      {matches.length === 0 ? (
        <div className="empty">No matches yet. Keep swiping.</div>
      ) : (
        <ul className="match-list">
          {matches.map((m) => (
            <li key={m.id} className="card match-item">
              <h3>{m.name}</h3>
              <p className="muted">{m.address}</p>
              <a href={mapsHref(m)} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
