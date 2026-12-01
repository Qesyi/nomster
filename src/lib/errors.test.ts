import { describe, expect, it } from 'vitest'
import { AppError, fromServerCode, toAppError } from './errors'

describe('errors', () => {
  it('maps known server codes to friendly text', () => {
    expect(fromServerCode('rate_limited').message).toMatch(/little while/i)
  })
  it('falls back for unknown server codes and never leaks server text', () => {
    const e = fromServerCode('weird_internal_code')
    expect(e.code).toBe('unknown')
    expect(e.message).toMatch(/something went wrong/i)
  })
  it('recognises network failures', () => {
    expect(toAppError(new TypeError('Failed to fetch')).code).toBe('network')
  })
  it('recognises a missing room from Postgres P0002', () => {
    expect(toAppError({ code: 'P0002', message: 'room not found' }).code).toBe('room_not_found')
  })
  it('passes AppError through untouched', () => {
    const e = new AppError('forbidden')
    expect(toAppError(e)).toBe(e)
  })
})
