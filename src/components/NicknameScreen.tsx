import { useState, type FormEvent } from 'react'
import { Logo } from './Logo'

interface Props {
  initial: string
  busy?: boolean
  error?: string | null
  joining?: boolean
  onSubmit: (nickname: string) => void
}

export function NicknameScreen({ initial, busy, error, joining, onSubmit }: Props) {
  const [value, setValue] = useState(initial)
  const [touched, setTouched] = useState(false)
  const trimmed = value.trim()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (trimmed) onSubmit(trimmed)
  }

  return (
    <form className="screen" onSubmit={submit} noValidate>
      <div className="brand"><Logo /><h1>Nomster</h1></div>
      <p className="muted">
        {joining ? "You've been invited to a room. Pick a name so they know who's swiping." : 'Swipe restaurants together, match when you both say yes.'}
      </p>
      <div className="card">
        <label htmlFor="nickname">Your name</label>
        <input
          id="nickname" value={value} onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. Sam" maxLength={20} autoComplete="given-name" autoFocus
          aria-invalid={touched && !trimmed} aria-describedby="nickname-err"
        />
        <button type="submit" style={{ marginTop: 12 }} disabled={busy}>{busy ? 'One moment…' : 'Continue'}</button>
        <div className="err" id="nickname-err" role="alert">
          {touched && !trimmed ? 'Enter a name.' : error}
        </div>
      </div>
    </form>
  )
}
