import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'
import { AppError, fromServerCode, toAppError } from './errors'
import { normalizeCode } from './constants'
import { supabase } from './supabase'
import type { CreateRoomInput, Restaurant, Room, RoomState, VoteMap } from './types'

async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(fn, { body })
  if (!error) return data as T
  if (error instanceof FunctionsHttpError) {
    const payload = await error.context.json().catch(() => null)
    throw fromServerCode(payload?.code)
  }
  if (error instanceof FunctionsFetchError) throw new AppError('network')
  throw toAppError(error)
}

export async function createRoom(input: CreateRoomInput): Promise<string> {
  const { code } = await invoke<{ code: string }>('create-room', { ...input })
  return code
}

export async function requestMoreRestaurants(code: string): Promise<number> {
  const { added } = await invoke<{ added: number }>('more-restaurants', { code })
  return added
}

export async function joinRoom(code: string, nickname: string): Promise<Room> {
  const { data, error } = await supabase.rpc('join_room', { p_code: normalizeCode(code), p_nickname: nickname })
  if (error) throw toAppError(error)
  return data as Room
}

export async function leaveRoom(code: string): Promise<void> {
  const { error } = await supabase.rpc('leave_room', { p_code: normalizeCode(code) })
  if (error) throw toAppError(error)
}

export async function loadRoomState(code: string, userId: string): Promise<RoomState> {
  const [rs, vs, ms] = await Promise.all([
    supabase.from('restaurants').select('*').eq('room_code', code).order('created_at').order('name'),
    supabase.from('votes').select('restaurant_id, vote').eq('room_code', code).eq('user_id', userId),
    supabase.rpc('room_matches', { p_code: code }),
  ])
  if (rs.error) throw toAppError(rs.error)
  if (vs.error) throw toAppError(vs.error)
  if (ms.error) throw toAppError(ms.error)
  const myVotes: VoteMap = {}
  for (const v of vs.data ?? []) myVotes[v.restaurant_id] = v.vote
  return {
    restaurants: (rs.data ?? []) as Restaurant[],
    myVotes,
    matches: (ms.data ?? []) as Restaurant[],
  }
}

export async function fetchMatches(code: string): Promise<Restaurant[]> {
  const { data, error } = await supabase.rpc('room_matches', { p_code: code })
  if (error) throw toAppError(error)
  return (data ?? []) as Restaurant[]
}

export async function castVote(code: string, restaurantId: string, userId: string, vote: boolean): Promise<void> {
  const { error } = await supabase
    .from('votes')
    .upsert({ room_code: code, restaurant_id: restaurantId, user_id: userId, vote }, { onConflict: 'restaurant_id,user_id' })
  if (error) throw toAppError(error)
}

export async function deleteVote(restaurantId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('votes').delete().eq('restaurant_id', restaurantId).eq('user_id', userId)
  if (error) throw toAppError(error)
}
