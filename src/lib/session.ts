import { AuthApiError } from '@supabase/supabase-js'
import { AppError } from './errors'
import { supabase } from './supabase'

/**
 * Every device gets an anonymous Supabase user. That identity is what row-level security checks,
 * so votes and rooms can't be forged or read by strangers (v1 trusted a client-chosen device id).
 */
export async function ensureSession(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  if (data.session) {
    // Verify with the server: a saved session can outlive its user if the project was reset.
    const { error } = await supabase.auth.getUser()
    if (!error) return data.session.user.id
    if (error instanceof AuthApiError && (error.status === 401 || error.status === 403)) {
      await supabase.auth.signOut({ scope: 'local' })
    } else {
      return data.session.user.id // transient error: keep the session, don't punish the user
    }
  }
  const { data: fresh, error } = await supabase.auth.signInAnonymously()
  if (error || !fresh.user) throw new AppError('auth_failed')
  return fresh.user.id
}
