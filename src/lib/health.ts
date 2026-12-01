import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

export type Health = 'ok' | 'down'

/**
 * Pings Supabase's auth health endpoint. A paused or deleted project does not answer at all,
 * which is exactly the failure that took v1 down silently.
 */
export async function checkBackend(timeoutMs = 6000, fetchImpl: typeof fetch = fetch): Promise<Health> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetchImpl(`${SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: SUPABASE_ANON_KEY },
      signal: ctrl.signal,
    })
    return res.ok ? 'ok' : 'down'
  } catch {
    return 'down'
  } finally {
    clearTimeout(timer)
  }
}
