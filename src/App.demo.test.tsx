import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./lib/env', () => ({ isConfigured: true, DEMO: true, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', SENTRY_DSN: '' }))

import App from './App'
import { ToastProvider } from './hooks/toast'
import { resetDemoBackend } from './lib/backend/demo'

beforeEach(() => {
  localStorage.clear()
  resetDemoBackend()
  history.replaceState(null, '', '/')
})

describe('full demo flow (real UI, fake backend)', () => {
  it('landing → name → create room → share → swipe → undo', async () => {
    const user = userEvent.setup()
    render(<ToastProvider><App /></ToastProvider>)
    const wait = { timeout: 4000 }

    expect(await screen.findByText(/Demo mode/i, {}, wait)).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Get started' }, wait))

    await user.type(await screen.findByLabelText('Your name', {}, wait), 'Sam')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await user.click(await screen.findByRole('button', { name: /create a room/i }, wait))
    expect(await screen.findByRole('heading', { name: 'Room ready' }, wait)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Start swiping' }))
    const like = await screen.findByRole('button', { name: 'Like' }, wait)
    await vi.waitFor(() => expect(like).toBeEnabled(), wait)

    expect(screen.getByRole('button', { name: 'Undo last swipe' })).toBeDisabled()
    await user.click(like)
    expect(await screen.findByRole('button', { name: 'Undo last swipe' }, wait)).toBeEnabled()
    expect(screen.getByText(/11 left/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Undo last swipe' }))
    expect(await screen.findByText(/12 left/, {}, wait)).toBeInTheDocument()
  }, 20000)

  it('lets you leave a room, and Stay keeps you in it', async () => {
    const user = userEvent.setup()
    render(<ToastProvider><App /></ToastProvider>)
    const wait = { timeout: 4000 }
    await user.click(await screen.findByRole('button', { name: 'Get started' }, wait))
    await user.type(await screen.findByLabelText('Your name', {}, wait), 'Sam')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.click(await screen.findByRole('button', { name: /create a room/i }, wait))
    await screen.findByRole('heading', { name: 'Room ready' }, wait)

    await user.click(screen.getByRole('button', { name: 'Leave room' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Stay' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localStorage.getItem('nomster.room')).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Leave room' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Leave' }))
    expect(await screen.findByRole('button', { name: /create a room/i }, wait)).toBeInTheDocument()
    expect(localStorage.getItem('nomster.room')).toBeNull()
    await vi.waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('nomster.demo.rooms') ?? '{}') as Record<string, { leftAt: number | null }>
      expect(Object.values(saved)[0].leftAt).not.toBeNull()
    }, wait)
  }, 20000)

  it('returning users can open About from the logo, rename, and join by code', async () => {
    localStorage.setItem('nomster.nickname', 'Sam')
    const user = userEvent.setup()
    render(<ToastProvider><App /></ToastProvider>)
    const wait = { timeout: 4000 }

    await user.click(await screen.findByRole('button', { name: 'About Nomster' }, wait))
    await user.click(await screen.findByRole('button', { name: 'Get started' }, wait))
    expect(await screen.findByText(/Hi, Sam/, {}, wait)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Change name' }))
    const field = screen.getByLabelText('Display name')
    await user.clear(field)
    await user.type(field, 'Jo')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText(/Hi, Jo/)).toBeInTheDocument()
    expect(localStorage.getItem('nomster.nickname')).toBe('Jo')

    await user.type(screen.getByLabelText('Room code'), 'abc')
    await user.click(screen.getByRole('button', { name: 'Join room' }))
    expect(screen.getByText('Room codes are 6 letters and numbers.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Room code'))
    await user.type(screen.getByLabelText('Room code'), 'zzzzzz')
    await user.click(screen.getByRole('button', { name: 'Join room' }))
    expect(await screen.findByText(/room doesn.t exist/i, {}, wait)).toBeInTheDocument()
  }, 20000)

  it('joins an existing room by typing its code', async () => {
    const user = userEvent.setup()
    const wait = { timeout: 4000 }
    const first = render(<ToastProvider><App /></ToastProvider>)
    await user.click(await screen.findByRole('button', { name: 'Get started' }, wait))
    await user.type(await screen.findByLabelText('Your name', {}, wait), 'Sam')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.click(await screen.findByRole('button', { name: /create a room/i }, wait))
    const heading = await screen.findByRole('heading', { name: 'Room ready' }, wait)
    const code = (heading.closest('.screen')?.querySelector('.code')?.textContent ?? '').trim()
    expect(code).toMatch(/^[A-Z0-9]{6}$/)
    first.unmount()

    localStorage.removeItem('nomster.room')
    render(<ToastProvider><App /></ToastProvider>)
    await user.type(await screen.findByLabelText('Room code', {}, wait), code.toLowerCase())
    await user.click(screen.getByRole('button', { name: 'Join room' }))
    expect(await screen.findByRole('button', { name: 'Like' }, wait)).toBeInTheDocument()
  }, 20000)

  it('resumes the saved room after a reload', async () => {
    const user = userEvent.setup()
    const first = render(<ToastProvider><App /></ToastProvider>)
    const wait = { timeout: 4000 }
    await user.click(await screen.findByRole('button', { name: 'Get started' }, wait))
    await user.type(await screen.findByLabelText('Your name', {}, wait), 'Sam')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.click(await screen.findByRole('button', { name: /create a room/i }, wait))
    await screen.findByRole('heading', { name: 'Room ready' }, wait)
    first.unmount()

    render(<ToastProvider><App /></ToastProvider>)
    expect(await screen.findByRole('button', { name: 'Like' }, wait)).toBeInTheDocument()
  }, 20000)
})
