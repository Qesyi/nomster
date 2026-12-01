import { useState } from 'react'
import { useToast } from '../hooks/toast'
import { useRoom } from '../hooks/useRoom'
import { LeaveSheet } from './LeaveSheet'
import { MatchesScreen } from './MatchesScreen'
import { MatchOverlay } from './MatchOverlay'
import { ShareScreen } from './ShareScreen'
import { LoadingScreen, MessageScreen } from './StatusScreens'
import { SwipeScreen } from './SwipeScreen'

type View = 'share' | 'swipe' | 'matches'

interface Props {
  code: string
  nickname: string
  userId: string
  initialView: 'share' | 'swipe'
  onLeave: () => void
}

export function RoomView({ code, nickname, userId, initialView, onLeave }: Props) {
  const { notify } = useToast()
  const [view, setView] = useState<View>(initialView)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const room = useRoom({ code, nickname, userId, onError: (e) => notify(e.message) })

  const topbar = (
    <header className="topbar">
      <button className="leave-btn" onClick={() => setConfirmLeave(true)} aria-label="Leave room">
        <svg viewBox="0 0 12 20" width="9" height="15" aria-hidden="true">
          <path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Leave
      </button>
      <span className="topbar-title">Room {code}</span>
      <span className="topbar-spacer" aria-hidden="true" />
    </header>
  )
  const sheet = confirmLeave && <LeaveSheet onConfirm={onLeave} onCancel={() => setConfirmLeave(false)} />

  if (room.status === 'loading') return <>{topbar}<LoadingScreen label="Loading your room…" />{sheet}</>
  if (room.status === 'error') {
    return (
      <>
        {topbar}
        <MessageScreen title="Couldn't load the room" action={{ label: 'Try again', onClick: () => void room.retry() }}>
          {room.loadError?.message}
        </MessageScreen>
        {sheet}
      </>
    )
  }

  return (
    <>
      {topbar}
      {view === 'share' && <ShareScreen code={code} swiping={initialView === 'swipe'} onContinue={() => setView('swipe')} />}
      {view === 'swipe' && (
        <SwipeScreen
          queue={room.queue} others={room.others} connection={room.connection}
          canUndo={room.canUndo} matchCount={room.matches.length} overlayOpen={!!room.fresh || confirmLeave}
          loadingMore={room.loadingMore}
          onVote={(id, yes) => void room.vote(id, yes)} onUndo={() => void room.undo()}
          onLoadMore={() => void room.loadMore().then((n) => n === 0 && notify('No new places found nearby.'))}
          onMatches={() => setView('matches')} onInvite={() => setView('share')}
        />
      )}
      {view === 'matches' && <MatchesScreen matches={room.matches} onBack={() => setView('swipe')} />}
      {room.fresh && <MatchOverlay restaurant={room.fresh} onClose={room.dismissFresh} />}
      {sheet}
    </>
  )
}
