import { useEffect, useRef } from 'react'

interface Props {
  onConfirm: () => void
  onCancel: () => void
}

/** Bottom action sheet confirming that the user wants to leave the room. */
export function LeaveSheet({ onConfirm, onCancel }: Props) {
  const stay = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    stay.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="sheet-backdrop" onClick={onCancel}>
      <div
        className="sheet" role="alertdialog" aria-modal="true"
        aria-labelledby="leave-title" aria-describedby="leave-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="leave-title">Leave this room?</h2>
        <p id="leave-desc" className="muted">
          Your swipes are kept for 24 hours. Open the same link or enter the code to jump back in.
          Once everyone has left, the room is deleted after 24 hours.
        </p>
        <button className="danger" onClick={onConfirm}>Leave</button>
        <button ref={stay} className="secondary" onClick={onCancel}>Stay</button>
      </div>
    </div>
  )
}
