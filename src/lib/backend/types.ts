import type { Health } from '../health'
import type { CreateRoomInput, Restaurant, Room, RoomEvents, RoomState } from '../types'

/** Everything the UI needs from a server. Two implementations: live (Supabase) and demo (in-memory). */
export interface Backend {
  readonly mode: 'live' | 'demo'
  checkHealth(): Promise<Health>
  ensureSession(): Promise<string>
  createRoom(input: CreateRoomInput): Promise<string>
  joinRoom(code: string, nickname: string): Promise<Room>
  /** Marks you as having left. Rooms where everyone has left are deleted after 24 hours. */
  leaveRoom(code: string): Promise<void>
  loadRoomState(code: string, userId: string): Promise<RoomState>
  fetchMatches(code: string): Promise<Restaurant[]>
  castVote(code: string, restaurantId: string, userId: string, vote: boolean): Promise<void>
  deleteVote(restaurantId: string, userId: string): Promise<void>
  requestMoreRestaurants(code: string): Promise<number>
  /** Starts realtime for a room; returns an unsubscribe function. */
  subscribe(code: string, userId: string, nickname: string, events: RoomEvents): () => void
}
