import { describe, expect, it, vi } from 'vitest'
import { checkBackend } from './health'

describe('checkBackend', () => {
  it('is ok on a 200', async () => {
    expect(await checkBackend(1000, vi.fn().mockResolvedValue({ ok: true }))).toBe('ok')
  })
  it('is down on a non-2xx', async () => {
    expect(await checkBackend(1000, vi.fn().mockResolvedValue({ ok: false }))).toBe('down')
  })
  it('is down when the host is unreachable (paused project)', async () => {
    expect(await checkBackend(1000, vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))).toBe('down')
  })
  it('is down when the request hangs past the timeout', async () => {
    const hang = ((_: unknown, init?: RequestInit) =>
      new Promise((_res, rej) => init?.signal?.addEventListener('abort', () => rej(new DOMException('x', 'AbortError'))))) as unknown as typeof fetch
    expect(await checkBackend(20, hang)).toBe('down')
  })
})
