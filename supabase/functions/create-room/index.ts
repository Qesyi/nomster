import { corsHeaders, errorResponse, HttpError, json } from '../_shared/cors.ts'
import { admin, globalCap, rateLimit, requireUser, SEARCH_DAILY_CAP, SEARCH_KINDS } from '../_shared/clients.ts'
import { pickDeck, placeToRow, randomRadiusM } from '../_shared/places.ts'
import { searchOrThrow } from '../_shared/search.ts'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 32 chars, no 0/O/1/I; 256 % 32 == 0 so no modulo bias

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (b) => ALPHABET[b % 32]).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'POST only')
    const userId = await requireUser(req)

    const body = await req.json().catch(() => null)
    const lat = Number(body?.lat)
    const lng = Number(body?.lng)
    const nickname = String(body?.nickname ?? '').trim().slice(0, 20)

    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new HttpError(400, 'Invalid location', 'bad_request')
    }
    if (!nickname) throw new HttpError(400, 'Nickname required', 'bad_request')

    await globalCap(SEARCH_KINDS, SEARCH_DAILY_CAP)
    await rateLimit(userId, 'create_room', 8)

    const radius = randomRadiusM()
    const places = pickDeck(await searchOrThrow(lat, lng, radius))
    if (!places.length) throw new HttpError(404, 'No restaurants found near you', 'no_results')

    let code = ''
    for (let attempt = 0; attempt < 5; attempt++) {
      code = newCode()
      const { error } = await admin.from('rooms').insert({
        code, lat, lng, radius_m: radius, filters: {}, created_by: userId,
      })
      if (!error) break
      if (error.code !== '23505' || attempt === 4) throw error
    }

    const { error: mErr } = await admin.from('room_members').insert({ room_code: code, user_id: userId, nickname })
    if (mErr) throw mErr
    const { error: rErr } = await admin.from('restaurants').insert(places.map((p, i) => placeToRow(p, code, i)))
    if (rErr) throw rErr

    return json({ code })
  } catch (e) {
    return errorResponse(e)
  }
})
