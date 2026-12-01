import { useState, type FormEvent } from 'react'
import { backend } from '../lib/backend'
import { DEMO } from '../lib/env'
import { isValidCode, normalizeCode } from '../lib/constants'
import { toAppError } from '../lib/errors'
import { getPosition } from '../lib/geo'
import { reportError } from '../lib/monitoring'
import { Logo } from './Logo'
import { NameSheet } from './NameSheet'

interface Props {
  nickname: string
  onCreated: (code: string) => void
  onJoin: (code: string) => void
  onRename: (name: string) => void
  onAbout: () => void
}

export function StartScreen({ nickname, onCreated, onJoin, onRename, onAbout }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [joinError, setJoinError] = useState<string | null>(null)
  const [renaming, setRenaming] = useState(false)

  const create = async () => {
    setBusy(true)
    setError(null)
    try {
      const { lat, lng } = DEMO ? { lat: 0, lng: 0 } : await getPosition()
      onCreated(await backend.createRoom({ lat, lng, nickname }))
    } catch (e) {
      const err = toAppError(e)
      if (err.code === 'unknown') reportError(e, { where: 'createRoom' })
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const join = (e: FormEvent) => {
    e.preventDefault()
    if (!isValidCode(code)) {
      setJoinError('Room codes are 6 letters and numbers.')
      return
    }
    setJoinError(null)
    onJoin(normalizeCode(code))
  }

  return (
    <div className="screen">
      <button type="button" className="brand brand-btn" onClick={onAbout} aria-label="About Nomster">
        <Logo />
        <span className="brand-name">Nomster</span>
      </button>
      <p className="muted greeting">
        Hi, {nickname}. <button type="button" className="inline-link" onClick={() => setRenaming(true)}>Change name</button>
      </p>

      <div className="card glass">
        <h2>Start a room</h2>
        <p className="muted">We use your location once to deal a shuffled deck of nearby restaurants. Then send the link to whoever you&rsquo;re eating with.</p>
        <button onClick={create} disabled={busy}>
          {busy ? 'Finding restaurants…' : 'Use my location & create a room'}
        </button>
        <div className="err" role="alert">{error}</div>
      </div>

      <form className="card glass" onSubmit={join} noValidate>
        <h2>Have a code?</h2>
        <label htmlFor="join-code">Room code</label>
        <input
          id="join-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="ABC234" maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          inputMode="text" className="code-input" aria-describedby="join-err"
        />
        <button type="submit" className="secondary" style={{ marginTop: 12 }} disabled={!code.trim()}>Join room</button>
        <div className="err" id="join-err" role="alert">{joinError}</div>
      </form>

      <button type="button" className="link" onClick={onAbout}>How Nomster works</button>
      {renaming && (
        <NameSheet
          initial={nickname}
          onSave={(n) => { onRename(n); setRenaming(false) }}
          onCancel={() => setRenaming(false)}
        />
      )}
    </div>
  )
}
