import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Entering } from './components/Entering'
import { Landing } from './components/Landing'
import { NicknameScreen } from './components/NicknameScreen'
import { RoomView } from './components/RoomView'
import { StartScreen } from './components/StartScreen'
import { LoadingScreen, MessageScreen, MisconfiguredScreen, UnavailableScreen } from './components/StatusScreens'
import { useHealth } from './hooks/useHealth'
import { useSession } from './hooks/useSession'
import { backend } from './lib/backend'
import { DEMO, isConfigured } from './lib/env'
import type { AppError } from './lib/errors'
import { initialRoute, readInviteCode, type Entry, type Screen } from './lib/route'
import { KEYS, storage } from './lib/storage'

function Shell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div id="app" className={wide ? 'wide' : undefined}>
      {DEMO && <div className="banner" role="note">Demo mode: sample restaurants and a simulated partner. Nothing leaves your device.</div>}
      {children}
      {!wide && (
        <footer className="attrib">
          Map data &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>
          {' · '}Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Geoapify</a>
        </footer>
      )}
    </div>
  )
}

export default function App() {
  if (!isConfigured) return <Shell><MisconfiguredScreen /></Shell>
  return <ConfiguredApp />
}

function ConfiguredApp() {
  const { health, recheck } = useHealth(true)
  const { session, retry: retrySession } = useSession(health === 'ok')

  const [invite] = useState(() => readInviteCode(location.search))
  const [nickname, setNickname] = useState(() => storage.get(KEYS.nickname) ?? '')
  const [route] = useState(() => initialRoute(invite, storage.get(KEYS.room), storage.get(KEYS.nickname) ?? ''))
  const [screen, setScreen] = useState<Screen>(route.screen)
  const [entry, setEntry] = useState<Entry | null>(route.entry)
  const [notice, setNotice] = useState<string | null>(null)

  // Every screen starts at the top (the landing page scrolls; the rest should not inherit its position).
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  const joined = useCallback((code: string) => {
    storage.set(KEYS.room, code)
    setScreen('room')
  }, [])

  const failed = useCallback((err: AppError) => {
    storage.remove(KEYS.room)
    setEntry(null)
    setNotice(err.message)
    setScreen(storage.get(KEYS.nickname) ? 'start' : 'nickname')
  }, [])

  const leave = useCallback(() => {
    // Best effort: if this fails, the 3-day inactivity cleanup still removes the room eventually.
    if (entry) void backend.leaveRoom(entry.code).catch(() => {})
    storage.remove(KEYS.room)
    history.replaceState(null, '', '/')
    setEntry(null)
    setScreen('start')
  }, [entry])

  const submitNickname = (name: string) => {
    storage.set(KEYS.nickname, name)
    setNickname(name)
    setNotice(null)
    if (invite) {
      setEntry({ code: invite, view: 'swipe' })
      setScreen('entering')
    } else {
      setScreen('start')
    }
  }

  if (health === 'checking') return <Shell><LoadingScreen label="Connecting…" /></Shell>
  if (health === 'down') return <Shell><UnavailableScreen onRetry={() => void recheck()} checking={false} /></Shell>
  if (session.status === 'error') {
    return (
      <Shell>
        <MessageScreen title="Couldn't start" action={{ label: 'Try again', onClick: retrySession }}>{session.error.message}</MessageScreen>
      </Shell>
    )
  }
  if (session.status !== 'ready') return <Shell><LoadingScreen /></Shell>

  return (
    <Shell wide={screen === 'landing'}>
      {screen === 'landing' && <Landing onStart={() => setScreen(nickname ? 'start' : 'nickname')} />}
      {screen === 'nickname' && (
        <NicknameScreen initial={nickname} error={notice} joining={!!invite} onSubmit={submitNickname} />
      )}
      {screen === 'start' && (
        <>
          {notice && <div className="banner" role="alert">{notice}</div>}
          <StartScreen
            nickname={nickname}
            onAbout={() => setScreen('landing')}
            onRename={(name) => {
              storage.set(KEYS.nickname, name)
              setNickname(name)
            }}
            onJoin={(code) => {
              setNotice(null)
              setEntry({ code, view: 'swipe' })
              setScreen('entering')
            }}
            onCreated={(code) => {
              setNotice(null)
              setEntry({ code, view: 'share' })
              setScreen('entering')
            }}
          />
        </>
      )}
      {screen === 'entering' && entry && <Entering code={entry.code} nickname={nickname} onJoined={() => joined(entry.code)} onFailed={failed} />}
      {screen === 'room' && entry && (
        <RoomView code={entry.code} nickname={nickname} userId={session.userId} initialView={entry.view} onLeave={leave} />
      )}
    </Shell>
  )
}
