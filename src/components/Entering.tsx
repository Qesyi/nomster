import { useEffect, useRef } from 'react'
import { backend } from '../lib/backend'
import { toAppError, type AppError } from '../lib/errors'
import { LoadingScreen } from './StatusScreens'

interface Props {
  code: string
  nickname: string
  onJoined: () => void
  onFailed: (e: AppError) => void
}

/** Joins a room (idempotent) and reports back. Used for invites, resume-on-reload and fresh rooms. */
export function Entering({ code, nickname, onJoined, onFailed }: Props) {
  const callbacks = useRef({ onJoined, onFailed })
  useEffect(() => {
    callbacks.current = { onJoined, onFailed }
  })

  useEffect(() => {
    let cancelled = false
    backend
      .joinRoom(code, nickname)
      .then(() => !cancelled && callbacks.current.onJoined())
      .catch((e) => !cancelled && callbacks.current.onFailed(toAppError(e)))
    return () => {
      cancelled = true
    }
  }, [code, nickname])

  return <LoadingScreen label="Joining your room…" />
}
