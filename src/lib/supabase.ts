import { createClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

// Placeholders keep module load from throwing when unconfigured; the UI checks `isConfigured` first.
export const supabase = createClient(
  SUPABASE_URL || 'http://localhost:54321',
  SUPABASE_ANON_KEY || 'missing-anon-key-placeholder',
  { auth: { persistSession: true, autoRefreshToken: true } },
)
