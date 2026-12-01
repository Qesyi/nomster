import { describe, expect, it } from 'vitest'
import { initialRoute, readInviteCode } from './route'

describe('readInviteCode', () => {
  it('reads and normalises a valid code', () => expect(readInviteCode('?room=ab3k9z')).toBe('AB3K9Z'))
  it('ignores junk', () => {
    expect(readInviteCode('?room=nope')).toBeNull()
    expect(readInviteCode('')).toBeNull()
  })
})

describe('initialRoute', () => {
  it('first-time visitors see the landing page', () => {
    expect(initialRoute(null, null, '')).toEqual({ screen: 'landing', entry: null })
  })
  it('returning visitors skip the landing page', () => {
    expect(initialRoute(null, null, 'Sam').screen).toBe('start')
  })
  it('invite links skip landing and ask for a name when unknown', () => {
    expect(initialRoute('AB3K9Z', null, '')).toEqual({ screen: 'nickname', entry: null })
  })
  it('invite links join straight away when the name is known', () => {
    expect(initialRoute('AB3K9Z', null, 'Sam')).toEqual({ screen: 'entering', entry: { code: 'AB3K9Z', view: 'swipe' } })
  })
  it('an invite wins over a saved room', () => {
    expect(initialRoute('AB3K9Z', 'ZZZZZZ', 'Sam').entry?.code).toBe('AB3K9Z')
  })
  it('resumes a saved room', () => {
    expect(initialRoute(null, 'zz9k2m', 'Sam').entry?.code).toBe('ZZ9K2M')
  })
  it('ignores a corrupt saved room', () => {
    expect(initialRoute(null, 'garbage', 'Sam').screen).toBe('start')
  })
})
