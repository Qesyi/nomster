import type { Connection } from '../hooks/useRoom'
import type { Restaurant } from '../lib/types'
import { SwipeDeck } from './SwipeDeck'

interface Props {
  queue: Restaurant[]
  others: string[]
  connection: Connection
  canUndo: boolean
  matchCount: number
  overlayOpen: boolean
  loadingMore: boolean
  onVote: (id: string, yes: boolean) => void
  onUndo: () => void
  onLoadMore: () => void
  onMatches: () => void
  onInvite: () => void
}

export function SwipeScreen(p: Props) {
  const partner = p.others.length > 0
  return (
    <div className="screen">
      <div className="presence" aria-live="polite">
        <span className={`dot ${partner ? '' : 'warn'}`} aria-hidden="true" />
        <span>{partner ? `With you: ${p.others.join(', ')}` : 'Waiting for the other person to open the link…'}</span>
        {p.connection === 'reconnecting' && <span className="conn">Reconnecting…</span>}
        {p.queue.length > 0 && <span className="left-count">{p.queue.length} left</span>}
      </div>
      <SwipeDeck
        queue={p.queue} canUndo={p.canUndo} keyboard={!p.overlayOpen} loadingMore={p.loadingMore}
        onVote={p.onVote} onUndo={p.onUndo} onLoadMore={p.onLoadMore}
      />
      <div className="row footer-actions">
        <button className="secondary" onClick={p.onMatches}>Matches{p.matchCount ? ` (${p.matchCount})` : ''}</button>
        <button className="secondary" onClick={p.onInvite}>Invite</button>
      </div>
    </div>
  )
}
