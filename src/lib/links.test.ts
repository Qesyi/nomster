import { describe, expect, it } from 'vitest'
import { mapsHref, roomLink } from './links'

describe('links', () => {
  it('builds an invite link', () => expect(roomLink('AB3K9Z', 'https://x.dev')).toBe('https://x.dev/?room=AB3K9Z'))
  it('prefers the stored maps link', () => {
    expect(mapsHref({ maps_uri: 'https://maps.google.com/?cid=1', name: 'A', address: null })).toBe('https://maps.google.com/?cid=1')
  })
  it('falls back to a search by name and address', () => {
    const href = mapsHref({ maps_uri: null, name: 'Café Luna', address: '1 Main St' })
    expect(href).toContain('google.com/maps/search')
    expect(decodeURIComponent(href)).toContain('Café Luna, 1 Main St')
  })
})
