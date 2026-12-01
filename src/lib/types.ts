export interface Restaurant {
  id: string
  room_code: string
  place_id: string
  name: string
  cuisine: string | null
  rating: number | null
  price_level: string | null
  address: string | null
  maps_uri: string | null
  photo_name: string | null
}

export interface Room {
  code: string
  lat: number
  lng: number
  radius_m: number
}

export type VoteMap = Record<string, boolean>
export type Swipe = 'yes' | 'no'

export interface RoomState {
  restaurants: Restaurant[]
  myVotes: VoteMap
  matches: Restaurant[]
}

export interface CreateRoomInput {
  lat: number
  lng: number
  nickname: string
}

export interface RoomEvents {
  /** Someone's vote changed: re-fetch matches. */
  onVotes: () => void
  onRestaurant: (r: Restaurant) => void
  /** Nicknames of everyone else currently in the room. */
  onPresence: (others: string[]) => void
  /** 'live' also means "re-sync now, you may have missed things". */
  onStatus: (s: 'live' | 'reconnecting') => void
}
