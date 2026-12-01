import { isValidCode, normalizeCode } from './constants'

export type View = 'share' | 'swipe'
export type Screen = 'landing' | 'nickname' | 'start' | 'entering' | 'room'
export interface Entry {
  code: string
  view: View
}

export function readInviteCode(search: string): string | null {
  const raw = new URLSearchParams(search).get('room')
  return raw && isValidCode(raw) ? normalizeCode(raw) : null
}

/** First screen: invite link > resume saved room > start > landing. */
export function initialRoute(
  invite: string | null,
  saved: string | null,
  nickname: string,
): { screen: Screen; entry: Entry | null } {
  if (invite) {
    return nickname
      ? { screen: 'entering', entry: { code: invite, view: 'swipe' } }
      : { screen: 'nickname', entry: null }
  }
  if (saved && nickname && isValidCode(saved)) {
    return { screen: 'entering', entry: { code: normalizeCode(saved), view: 'swipe' } }
  }
  return { screen: nickname ? 'start' : 'landing', entry: null }
}
