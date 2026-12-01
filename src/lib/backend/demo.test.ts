import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { demoBackend, resetDemoBackend } from './demo'

const ME = 'demo-me'
const noop = () => {}

beforeEach(() => {
  vi.useFakeTimers()
  resetDemoBackend()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function create(input: Partial<Parameters<typeof demoBackend.createRoom>[0]> = {}) {
  const p = demoBackend.createRoom({ lat: 0, lng: 0, nickname: 'Sam', ...input })
  await vi.advanceTimersByTimeAsync(1000)
  return p
}

describe('demo backend', () => {
  it('creates a room with a valid code and a deck', async () => {
    const code = await create()
    expect(code).toMatch(/^[A-Z0-9]{6}$/)
    const state = await (async () => {
      const p = demoBackend.loadRoomState(code, ME)
      await vi.advanceTimersByTimeAsync(500)
      return p
    })()
    expect(state.restaurants.length).toBe(12)
  })

  it('deals a different random deck per room, with no repeats inside one', async () => {
    const names = async () => {
      const code = await create()
      const p = demoBackend.loadRoomState(code, ME)
      await vi.advanceTimersByTimeAsync(500)
      return (await p).restaurants.map((r) => r.name)
    }
    const a = await names()
    expect(new Set(a).size).toBe(a.length)
    const decks = [a.join('|')]
    for (let i = 0; i < 4; i++) decks.push((await names()).join('|'))
    expect(new Set(decks).size).toBeGreaterThan(1)
  })

  it('rejects unknown rooms', async () => {
    const p = demoBackend.joinRoom('ZZZZZZ', 'Sam')
    const assertion = expect(p).rejects.toMatchObject({ code: 'room_not_found' })
    await vi.advanceTimersByTimeAsync(500)
    await assertion
  })

  it('keeps a room you left for 24 hours, rejoining resets the clock, then deletes it', async () => {
    const code = await create()
    const leave = demoBackend.leaveRoom(code)
    await vi.advanceTimersByTimeAsync(200)
    await leave

    // 23 h later: still there, and rejoining clears the "left" mark
    await vi.advanceTimersByTimeAsync(23 * 3600_000)
    const rejoin = demoBackend.joinRoom(code, 'Sam')
    await vi.advanceTimersByTimeAsync(500)
    await expect(rejoin).resolves.toMatchObject({ code })

    // 30 h after rejoining is fine because the room is occupied again
    await vi.advanceTimersByTimeAsync(30 * 3600_000)
    const again = demoBackend.joinRoom(code, 'Sam')
    await vi.advanceTimersByTimeAsync(500)
    await expect(again).resolves.toMatchObject({ code })

    // leave and stay away past 24 h: the room is gone
    const leave2 = demoBackend.leaveRoom(code)
    await vi.advanceTimersByTimeAsync(200)
    await leave2
    await vi.advanceTimersByTimeAsync(25 * 3600_000)
    const gone = demoBackend.joinRoom(code, 'Sam')
    const assertion = expect(gone).rejects.toMatchObject({ code: 'room_not_found' })
    await vi.advanceTimersByTimeAsync(500)
    await assertion
  })

  it('"search wider" adds restaurants', async () => {
    const code = await create()
    const p = demoBackend.requestMoreRestaurants(code)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await p).toBe(10)
  })

  it('simulated partner joins, swipes, and creates a match', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0) // partner likes everything
    const code = await create()
    const events = { onVotes: vi.fn(), onRestaurant: noop, onPresence: vi.fn(), onStatus: vi.fn() }
    const stop = demoBackend.subscribe(code, ME, 'Sam', events)

    await vi.advanceTimersByTimeAsync(3100)
    expect(events.onPresence).toHaveBeenCalledWith(['Alex'])

    const state = demoBackend.loadRoomState(code, ME)
    await vi.advanceTimersByTimeAsync(300)
    const first = (await state).restaurants[0]
    const vote = demoBackend.castVote(code, first.id, ME, true)
    await vi.advanceTimersByTimeAsync(300)
    await vote

    await vi.advanceTimersByTimeAsync(2300)
    expect(events.onVotes).toHaveBeenCalled()
    const m = demoBackend.fetchMatches(code)
    await vi.advanceTimersByTimeAsync(200)
    expect((await m).map((r) => r.id)).toContain(first.id)
    stop()
  })

  it('undo removes a vote', async () => {
    const code = await create()
    const s1 = demoBackend.loadRoomState(code, ME)
    await vi.advanceTimersByTimeAsync(300)
    const first = (await s1).restaurants[0]
    const v = demoBackend.castVote(code, first.id, ME, true)
    await vi.advanceTimersByTimeAsync(300)
    await v
    const d = demoBackend.deleteVote(first.id, ME)
    await vi.advanceTimersByTimeAsync(300)
    await d
    const s2 = demoBackend.loadRoomState(code, ME)
    await vi.advanceTimersByTimeAsync(300)
    expect((await s2).myVotes[first.id]).toBeUndefined()
  })

  it('can simulate an outage for previewing the outage screen', async () => {
    history.replaceState(null, '', '/?demo_down=1')
    const p = demoBackend.checkHealth()
    await vi.advanceTimersByTimeAsync(300)
    expect(await p).toBe('down')
    history.replaceState(null, '', '/')
  })
})
