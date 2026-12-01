import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./lib/env', () => ({
  isConfigured: true, DEMO: false, SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k'.repeat(40), SENTRY_DSN: '',
}))
const checkBackend = vi.fn()
vi.mock('./lib/health', () => ({ checkBackend: (...a: unknown[]) => checkBackend(...a) }))
const ensureSession = vi.fn()
vi.mock('./lib/session', () => ({ ensureSession: () => ensureSession() }))

import App from './App'
import { ToastProvider } from './hooks/toast'

const renderApp = () => render(<ToastProvider><App /></ToastProvider>)

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
  checkBackend.mockReset()
  ensureSession.mockReset().mockResolvedValue('user-1')
})

describe('App', () => {
  it('shows a friendly screen instead of a broken UI when the backend is down', async () => {
    checkBackend.mockResolvedValue('down')
    renderApp()
    expect(await screen.findByText('Nomster is taking a break')).toBeInTheDocument()
    expect(ensureSession).not.toHaveBeenCalled()
  })

  it('first-time visitors get the landing page, then the name screen', async () => {
    checkBackend.mockResolvedValue('ok')
    renderApp()
    await userEvent.click(await screen.findByRole('button', { name: 'Get started' }))
    expect(await screen.findByLabelText('Your name')).toBeInTheDocument()
  })

  it('returning visitors skip the landing page', async () => {
    localStorage.setItem('nomster.nickname', 'Sam')
    checkBackend.mockResolvedValue('ok')
    renderApp()
    expect(await screen.findByRole('button', { name: /create a room/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Get started' })).not.toBeInTheDocument()
  })

  it('an invite link without a saved name asks for one', async () => {
    history.replaceState(null, '', '/?room=AB3K9Z')
    checkBackend.mockResolvedValue('ok')
    renderApp()
    expect(await screen.findByText(/been invited/i)).toBeInTheDocument()
  })

  it('shows a retry when the session cannot start', async () => {
    checkBackend.mockResolvedValue('ok')
    ensureSession.mockRejectedValue(new Error('boom'))
    renderApp()
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
