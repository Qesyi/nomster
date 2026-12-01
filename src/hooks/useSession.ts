import { useCallback, useEffect, useState } from 'react'
import { toAppError, type AppError } from '../lib/errors'
import { backend } from '../lib/backend'

type SessionState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; userId: string }
  | { status: 'error'; error: AppError }

export function useSession(enabled: boolean) {
  const [state, setState] = useState<SessionState>({ status: 'idle' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    backend
      .ensureSession()
      .then((userId) => !cancelled && setState({ status: 'ready', userId }))
      .catch((e) => !cancelled && setState({ status: 'error', error: toAppError(e) }))
    return () => {
      cancelled = true
    }
  }, [enabled, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { session: state, retry }
}
