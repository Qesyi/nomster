import { useCallback, useEffect, useState } from 'react'
import { backend } from '../lib/backend'
import type { Health } from '../lib/health'

export function useHealth(enabled: boolean) {
  const [health, setHealth] = useState<Health | 'checking'>('checking')

  const recheck = useCallback(async () => {
    setHealth('checking')
    setHealth(await backend.checkHealth())
  }, [])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void backend.checkHealth().then((h) => !cancelled && setHealth(h))
    return () => {
      cancelled = true
    }
  }, [enabled])

  // While down, keep probing so the app recovers on its own once the backend is restored.
  useEffect(() => {
    if (health !== 'down') return
    const t = setInterval(() => void backend.checkHealth().then((h) => h === 'ok' && setHealth('ok')), 20_000)
    return () => clearInterval(t)
  }, [health])

  return { health, recheck }
}
