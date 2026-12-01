import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Landing } from './Landing'
import { LeaveSheet } from './LeaveSheet'
import { MatchOverlay } from './MatchOverlay'
import { NicknameScreen } from './NicknameScreen'
import { UnavailableScreen } from './StatusScreens'

describe('Landing', () => {
  it('starts the flow', async () => {
    const onStart = vi.fn()
    render(<Landing onStart={onStart} />)
    await userEvent.click(screen.getByRole('button', { name: 'Get started' }))
    expect(onStart).toHaveBeenCalled()
  })
})

describe('LeaveSheet', () => {
  it('confirms, cancels, and closes on Escape', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(<LeaveSheet onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.getByRole('alertdialog', { name: 'Leave this room?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Leave' }))
    expect(onConfirm).toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('NicknameScreen', () => {
  it('rejects an empty name', async () => {
    const onSubmit = vi.fn()
    render(<NicknameScreen initial="" onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name.')
  })

  it('submits a trimmed name', async () => {
    const onSubmit = vi.fn()
    render(<NicknameScreen initial="" onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Your name'), '  Sam ')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onSubmit).toHaveBeenCalledWith('Sam')
  })
})

describe('MatchOverlay', () => {
  const place = { id: '1', room_code: 'ABC234', place_id: 'p', name: 'Pizza Palace', cuisine: null, rating: null, price_level: null, address: '1 Main St', maps_uri: null, photo_name: null }

  it('announces the match as a dialog and closes on Escape', async () => {
    const onClose = vi.fn()
    render(<MatchOverlay restaurant={place} onClose={onClose} />)
    expect(screen.getByRole('dialog', { name: /match/i })).toBeInTheDocument()
    expect(screen.getByText('Pizza Palace')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})

describe('UnavailableScreen', () => {
  it('lets the user retry', async () => {
    const onRetry = vi.fn()
    render(<UnavailableScreen onRetry={onRetry} checking={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
  })
})
