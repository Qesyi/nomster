const PRICE_SYMBOL: Record<string, string> = {
  PRICE_LEVEL_FREE: 'Free',
  PRICE_LEVEL_INEXPENSIVE: '$',
  PRICE_LEVEL_MODERATE: '$$',
  PRICE_LEVEL_EXPENSIVE: '$$$',
  PRICE_LEVEL_VERY_EXPENSIVE: '$$$$',
}

export function priceLabel(level: string | null | undefined): string {
  return (level && PRICE_SYMBOL[level]) || ''
}

export const ROOM_CODE_RE = /^[A-Z0-9]{6}$/
export const normalizeCode = (raw: string): string => raw.trim().toUpperCase()
export const isValidCode = (raw: string): boolean => ROOM_CODE_RE.test(normalizeCode(raw))
