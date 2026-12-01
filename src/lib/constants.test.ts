import { describe, expect, it } from 'vitest'
import { isValidCode, normalizeCode, priceLabel } from './constants'

describe('room codes', () => {
  it('normalises case and whitespace', () => expect(normalizeCode('  ab3k9z ')).toBe('AB3K9Z'))
  it('accepts 6 alphanumerics', () => expect(isValidCode('ab3k9z')).toBe(true))
  it.each(['', 'ABC', 'ABCDEFG', 'AB-K9Z', 'AB K9Z'])('rejects %j', (c) => expect(isValidCode(c)).toBe(false))
})

describe('priceLabel', () => {
  it('maps Places price levels', () => {
    expect(priceLabel('PRICE_LEVEL_MODERATE')).toBe('$$')
    expect(priceLabel('PRICE_LEVEL_FREE')).toBe('Free')
  })
  it('is empty for unknown or missing', () => {
    expect(priceLabel(null)).toBe('')
    expect(priceLabel('WAT')).toBe('')
  })
})
