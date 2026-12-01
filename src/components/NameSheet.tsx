import { useEffect, useState, type FormEvent } from 'react'

interface Props {
  initial: string
  onSave: (name: string) => void
  onCancel: () => void
}

/** Sheet for changing the saved display name. */
export function NameSheet({ initial, onSave, onCancel }: Props) {
  const [value, setValue] = useState(initial)
  const trimmed = value.trim()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (trimmed) onSave(trimmed)
  }

  return (
    <div className="sheet-backdrop" onClick={onCancel}>
      <form
        className="sheet" role="dialog" aria-modal="true" aria-labelledby="name-title"
        onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate
      >
        <h2 id="name-title">Your name</h2>
        <p className="muted">This is what the other person sees when you join their room.</p>
        <input
          aria-label="Display name" value={value} onChange={(e) => setValue(e.target.value)}
          maxLength={20} autoComplete="given-name" autoFocus
        />
        <button type="submit" disabled={!trimmed}>Save</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </form>
    </div>
  )
}
