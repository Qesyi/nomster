const MESSAGES: Record<string, string> = {
  network: "Can't reach Nomster right now. Check your connection and try again.",
  unauthenticated: 'Your session expired. Reload the page to continue.',
  auth_failed: "Couldn't start a session. Please reload and try again.",
  forbidden: "You're not in that room.",
  room_not_found: "That room doesn't exist (or it expired). Ask for a fresh link.",
  rate_limited: "You've done that a lot recently. Give it a little while and try again.",
  no_results: 'We couldn’t find any restaurants near you. Try again from a busier area.',
  daily_cap: 'Nomster has hit its daily search limit (it runs on a free plan). Try again tomorrow.',
  places_denied: "The restaurant search isn't available right now. Try again later.",
  places_quota: 'The restaurant search is at its limit right now. Try again later.',
  places_error: "The restaurant data provider had a problem. Try again in a moment.",
  geo_denied: 'Location permission denied. Allow location for this site in your browser settings and try again.',
  geo_unavailable: "Couldn't determine your location. Try again with a better signal.",
  geo_timeout: 'Getting your location timed out. Try again.',
  geo_unsupported: "This browser can't share its location.",
}

export class AppError extends Error {
  readonly code: string
  constructor(code: string, message?: string) {
    super(message ?? MESSAGES[code] ?? 'Something went wrong. Please try again.')
    this.name = 'AppError'
    this.code = code
  }
}

/** Server error codes we want to show a friendly message for; the server's own text is ignored. */
export function fromServerCode(code: string | undefined): AppError {
  return new AppError(code && code in MESSAGES ? code : 'unknown')
}

export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e
  if (e instanceof TypeError && /fetch|network|load failed/i.test(e.message)) return new AppError('network')
  if (e && typeof e === 'object' && 'code' in e && (e as { code: unknown }).code === 'P0002') {
    return new AppError('room_not_found')
  }
  return new AppError('unknown')
}
