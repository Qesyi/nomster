import { corsHeaders, errorResponse, HttpError, json } from '../_shared/cors.ts'
import { admin, globalCap, rateLimit, requireUser, SEARCH_DAILY_CAP, SEARCH_KINDS, userClient } from '../_shared/clients.ts'
import { pickDeck, placeToRow } from '../_shared/places.ts'
import { searchOrThrow } from '../_shared/search.ts'

const MAX_RADIUS_M = 20000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'POST only')
    const userId = await requireUser(req)

    const body = await req.json().catch(() => null)
    const code = String(body?.code ?? '').toUpperCase()
    if (!/^[A-Z0-9]{6}$/.test(code)) throw new HttpError(400, 'Invalid room code', 'bad_request')

    // Reading the room as the caller means RLS proves they are a member.
    const { data: room, error } = await userClient(req).from('rooms').select('*').eq('code', code).maybeSingle()
    if (error) throw error
    if (!room) throw new HttpError(403, 'Not a member of this room', 'forbidden')

    await globalCap(SEARCH_KINDS, SEARCH_DAILY_CAP)
    await rateLimit(userId, 'more_restaurants', 6)

    // Widen the search each time so the pool grows beyond what this room has already seen.
    const radius = Math.min(Math.round(room.radius_m * 1.8), MAX_RADIUS_M)
    const places = await searchOrThrow(room.lat, room.lng, radius)

    const { data: existing, error: exErr } = await admin.from('restaurants').select('place_id').eq('room_code', code)
    if (exErr) throw exErr
    const seen = new Set((existing ?? []).map((r: { place_id: string }) => r.place_id))
    const fresh = pickDeck(places.filter((p) => !seen.has(p.id)))

    await admin.from('rooms').update({ radius_m: radius }).eq('code', code)

    if (fresh.length) {
      const { error: insErr } = await admin
        .from('restaurants')
        .upsert(fresh.map((p, i) => placeToRow(p, code, i)), { onConflict: 'room_code,place_id', ignoreDuplicates: true })
      if (insErr) throw insErr
    }
    return json({ added: fresh.length, radius })
  } catch (e) {
    return errorResponse(e)
  }
})
