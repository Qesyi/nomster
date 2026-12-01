import type { ReactNode } from 'react'
import { Logo } from './Logo'

export function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="status-screen" role="status">
      <div className="spinner" aria-hidden="true" />
      <p className="muted">{label}</p>
    </div>
  )
}

interface MessageProps {
  title: string
  children: ReactNode
  action?: { label: string; onClick: () => void; busy?: boolean }
}

export function MessageScreen({ title, children, action }: MessageProps) {
  return (
    <div className="status-screen">
      <Logo />
      <h1>{title}</h1>
      <p className="muted">{children}</p>
      {action && (
        <button onClick={action.onClick} disabled={action.busy} style={{ maxWidth: 220 }}>
          {action.busy ? 'Checking…' : action.label}
        </button>
      )}
    </div>
  )
}

export function UnavailableScreen({ onRetry, checking }: { onRetry: () => void; checking: boolean }) {
  return (
    <MessageScreen title="Nomster is taking a break" action={{ label: 'Try again', onClick: onRetry, busy: checking }}>
      We can't reach our servers right now. This is on us, not you. We'll keep retrying automatically.
    </MessageScreen>
  )
}

export function MisconfiguredScreen() {
  return (
    <MessageScreen title="Setup needed">
      This build has no backend configured. Set <code>VITE_SUPABASE_URL</code> and{' '}
      <code>VITE_SUPABASE_ANON_KEY</code> and rebuild (see the README).
    </MessageScreen>
  )
}
