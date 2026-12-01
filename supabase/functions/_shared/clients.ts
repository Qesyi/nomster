import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { HttpError } from './cors.ts'

const url = Deno.env.get('SUPABASE_URL')!
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

/** Privileged client: bypasses RLS. Only use after you have authenticated the caller. */
export const admin: SupabaseClient = createClient(url, serviceKey, {
  auth: { persistSession: false },
})

/** Client acting as the caller, so RLS applies to every query. */
export function userClient(req: Request): SupabaseClient {
  return createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
}

export async function requireUser(req: Request): Promise<string> {
  const { data, error } = await userClient(req).auth.getUser()
  if (error || !data.user) throw new HttpError(401, 'Sign-in required', 'unauthenticated')
  return data.user.id
}

/** Allows `limit` events of `kind` per user per hour; records this one. */
export async function rateLimit(userId: string, kind: string, limit: number): Promise<void> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count, error } = await admin
    .from('api_events')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('kind', kind)
    .gte('created_at', since)
  if (error) throw error
  if ((count ?? 0) >= limit) {
    throw new HttpError(429, 'Too many requests — try again in a while.', 'rate_limited')
  }
  const { error: insErr } = await admin.from('api_events').insert({ user_id: userId, kind })
  if (insErr) throw insErr
}

/**
 * Global kill switch. Per-user limits can be dodged by creating new anonymous accounts, so this caps
 * total map-search calls per rolling 24h across everyone, so a flood of fake accounts can't burn the free daily quota.
 */
export async function globalCap(kinds: string[], limit: number): Promise<void> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { count, error } = await admin
    .from('api_events')
    .select('id', { count: 'exact', head: true })
    .in('kind', kinds)
    .gte('created_at', since)
  if (error) throw error
  if ((count ?? 0) >= limit) {
    throw new HttpError(503, 'Daily limit reached', 'daily_cap')
  }
}

export const SEARCH_KINDS = ['create_room', 'more_restaurants']
// Geoapify's free plan allows 3,000 credits a day and cannot bill you. This cap keeps us under that so
// the app degrades to "back tomorrow" instead of failing mid-day. Override with `supabase secrets set DAILY_SEARCH_CAP=...`.
export const SEARCH_DAILY_CAP = Number(Deno.env.get('DAILY_SEARCH_CAP') ?? 300)
