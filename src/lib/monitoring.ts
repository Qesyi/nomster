import { SENTRY_DSN } from './env'

type SentryModule = typeof import('@sentry/react')
let sentry: SentryModule | null = null

/** Loads Sentry lazily and only when a DSN is configured, so it costs nothing otherwise. */
export async function initMonitoring(): Promise<void> {
  if (!SENTRY_DSN) return
  try {
    sentry = await import('@sentry/react')
    sentry.init({ dsn: SENTRY_DSN, tracesSampleRate: 0 })
  } catch {
    sentry = null
  }
}

export function reportError(error: unknown, context?: Record<string, unknown>): void {
  if (sentry) sentry.captureException(error, { extra: context })
  else if (import.meta.env.DEV) console.error(error, context)
}
