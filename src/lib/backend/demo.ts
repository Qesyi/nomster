import { DEMO_PLACES } from '../demo/data'
import { AppError } from '../errors'
import { normalizeCode } from '../constants'
import { storage } from '../storage'
import type { Restaurant, Room, RoomEvents, RoomState } from '../types'
import type { Backend } from './types'

/**
 * In-memory fake of the whole backend, persisted to localStorage so reloads keep your room.
 * A simulated partner ("Alex") joins a few seconds in and swipes, so matches, presence and the
 * match overlay can all be exercised alone. Add ?demo_down=1 to preview the outage screen.
 */

const ME = 'demo-me'
const PARTNER = 'demo-partner'
const PARTNER_NAME = 'Alex'
const STORE_KEY = 'nomster.demo.rooms'
const LATENCY_MS = 250
const PARTNER_JOIN_MS = 3000
const PARTNER_SWIPE_MS = 2200
const PARTNER_LIKE_RATE = 0.45
const GRACE_MS = 24 * 60 * 60 * 1000 // same as the real backend: a room with nobody in it lives 24 h
const CUISINE_LABEL: Record<string, string | null> = {
  italian: 'Italian', chinese: 'Chinese', mexican: 'Mexican', japanese: 'Japanese', indian: 'Indian',
  fastfood: 'Fast food', cafe: 'Cafe', other: null,
}

interface DemoRoom {
  code: string
  restaurants: Restaurant[]
  votes: Record<string, Record<string, boolean>> // restaurantId -> userId -> vote
  leftAt: number | null // when you left (the simulated partner never does); expires after GRACE_MS
  order: number[] // shuffled catalogue indices, so every room gets a different deck
  offset: number // how many of `order` were already used (for "search wider")
}

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

let rooms: Record<string, DemoRoom> = load()

function load(): Record<string, DemoRoom> {
  try {
    return JSON.parse(storage.get(STORE_KEY) ?? '{}')
  } catch {
    return {}
  }
}
const save = () => storage.set(STORE_KEY, JSON.stringify(rooms))
const wait = (ms = LATENCY_MS) => new Promise((r) => setTimeout(r, ms))
const uuid = () => crypto.randomUUID()

function makeCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * 32)]).join('')
}

function pickPlaces(room: DemoRoom, count: number): Restaurant[] {
  const slice = room.order.slice(room.offset, room.offset + count).map((i) => DEMO_PLACES[i])
  room.offset += slice.length
  return slice.map((p) => ({
    id: uuid(), room_code: room.code, place_id: `demo-${p.name}`, name: p.name, cuisine: CUISINE_LABEL[p.cuisine] ?? null,
    // Like the real (OpenStreetMap) data: no rating, price or photo.
    rating: null, price_level: null, address: p.address, maps_uri: null, photo_name: null,
  }))
}

const matchesOf = (room: DemoRoom): Restaurant[] =>
  room.restaurants.filter((r) => Object.values(room.votes[r.id] ?? {}).filter(Boolean).length >= 2)

const getRoom = (code: string): DemoRoom => {
  const key = normalizeCode(code)
  const room = rooms[key]
  if (room?.leftAt != null && Date.now() - room.leftAt > GRACE_MS) {
    delete rooms[key]
    save()
    throw new AppError('room_not_found')
  }
  if (!room) throw new AppError('room_not_found')
  return room
}

export const demoBackend: Backend = {
  mode: 'demo',

  async checkHealth() {
    await wait(150)
    return new URLSearchParams(location.search).has('demo_down') ? 'down' : 'ok'
  },

  async ensureSession() {
    return ME
  },

  async createRoom() {
    await wait(700)
    const code = makeCode()
    const room: DemoRoom = {
      code, offset: 0, restaurants: [], votes: {}, leftAt: null, order: shuffled(DEMO_PLACES.length),
    }
    room.restaurants = pickPlaces(room, 12)
    if (!room.restaurants.length) throw new AppError('no_results')
    rooms[code] = room
    save()
    return code
  },

  async joinRoom(code): Promise<Room> {
    await wait()
    const room = getRoom(code)
    room.leftAt = null
    save()
    return { code: room.code, lat: 0, lng: 0, radius_m: 3000 }
  },

  async leaveRoom(code) {
    await wait(80)
    const room = rooms[normalizeCode(code)]
    if (room) {
      room.leftAt = Date.now()
      save()
    }
  },

  async loadRoomState(code, userId): Promise<RoomState> {
    await wait(120)
    const room = getRoom(code)
    const myVotes: RoomState['myVotes'] = {}
    for (const r of room.restaurants) {
      const v = room.votes[r.id]?.[userId]
      if (v !== undefined) myVotes[r.id] = v
    }
    return { restaurants: [...room.restaurants], myVotes, matches: matchesOf(room) }
  },

  async fetchMatches(code) {
    await wait(80)
    return matchesOf(getRoom(code))
  },

  async castVote(code, restaurantId, userId, vote) {
    await wait(120)
    const room = getRoom(code)
    room.votes[restaurantId] = { ...room.votes[restaurantId], [userId]: vote }
    save()
  },

  async deleteVote(restaurantId, userId) {
    await wait(120)
    for (const room of Object.values(rooms)) {
      if (room.votes[restaurantId]) delete room.votes[restaurantId][userId]
    }
    save()
  },

  async requestMoreRestaurants(code) {
    await wait(600)
    const room = getRoom(code)
    const more = pickPlaces(room, 10)
    room.restaurants.push(...more)
    save()
    return more.length
  },

  subscribe(code, _userId, _nickname, events: RoomEvents) {
    const timers: ReturnType<typeof setTimeout>[] = []
    const intervals: ReturnType<typeof setInterval>[] = []
    let partnerHere = false

    timers.push(setTimeout(() => events.onStatus('live'), 100))
    timers.push(
      setTimeout(() => {
        partnerHere = true
        events.onPresence([PARTNER_NAME])
      }, PARTNER_JOIN_MS),
    )

    // Alex swipes through the deck at a human pace.
    intervals.push(
      setInterval(() => {
        const room = rooms[code]
        if (!partnerHere || !room) return
        const next = room.restaurants.find((r) => room.votes[r.id]?.[PARTNER] === undefined)
        if (!next) return
        room.votes[next.id] = { ...room.votes[next.id], [PARTNER]: Math.random() < PARTNER_LIKE_RATE }
        save()
        events.onVotes()
      }, PARTNER_SWIPE_MS),
    )

    return () => {
      timers.forEach(clearTimeout)
      intervals.forEach(clearInterval)
    }
  },
}

/** Test helper: wipe demo data. */
export function resetDemoBackend() {
  rooms = {}
  storage.remove(STORE_KEY)
}

