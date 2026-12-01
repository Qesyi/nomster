export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '')
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''
export const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN ?? ''

/** False when the build was made without Supabase credentials (shows a setup screen instead of crashing). */
/** Demo mode swaps in a fake in-memory backend so the whole app runs locally with no accounts. */
export const DEMO = import.meta.env.VITE_DEMO === 'true'

export const isConfigured = DEMO || (SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20)
