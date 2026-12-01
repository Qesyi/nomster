import * as api from '../api'
import { checkBackend } from '../health'
import { ensureSession } from '../session'
import { supabase } from '../supabase'
import type { Restaurant } from '../types'
import type { Backend } from './types'

export const liveBackend: Backend = {
  mode: 'live',
  checkHealth: () => checkBackend(),
  ensureSession,
  createRoom: api.createRoom,
  joinRoom: api.joinRoom,
  leaveRoom: api.leaveRoom,
  loadRoomState: api.loadRoomState,
  fetchMatches: api.fetchMatches,
  castVote: api.castVote,
  deleteVote: api.deleteVote,
  requestMoreRestaurants: api.requestMoreRestaurants,

  subscribe(code, userId, nickname, events) {
    const channel = supabase
      .channel(`room:${code}`, { config: { presence: { key: userId } } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `room_code=eq.${code}` }, () => events.onVotes())
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'restaurants', filter: `room_code=eq.${code}` },
        (payload) => events.onRestaurant(payload.new as Restaurant),
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<{ nickname: string }>()
        events.onPresence(
          Object.entries(state)
            .filter(([key]) => key !== userId)
            .map(([, metas]) => metas[0]?.nickname ?? 'Someone'),
        )
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') {
          void channel.track({ nickname })
          events.onStatus('live')
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
          events.onStatus('reconnecting')
        }
      })
    return () => void supabase.removeChannel(channel)
  },
}
