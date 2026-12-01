import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Restaurant } from '../lib/types'
import { SwipeDeck } from './SwipeDeck'

const r = (id: string, extra: Partial<Restaurant> = {}): Restaurant => ({
  id, room_code: 'ABC234', place_id: `p-${id}`, name: `Place ${id}`, cuisine: 'Thai', rating: 4.5, price_level: 'PRICE_LEVEL_MODERATE',
  address: '1 Main St', maps_uri: null, photo_name: null, ...extra,
})

function setup(over: Partial<React.ComponentProps<typeof SwipeDeck>> = {}) {
  const props = {
    queue: [r('a'), r('b', { rating: 3.1, price_level: 'PRICE_LEVEL_EXPENSIVE' })], canUndo: false, keyboard: true, loadingMore: false,
    onVote: vi.fn(), onUndo: vi.fn(), onLoadMore: vi.fn(), ...over,
  }
  render(<SwipeDeck {...props} />)
  return props
}

describe('SwipeDeck', () => {
  it('shows the top card with cuisine, rating and price when known', () => {
    setup()
    expect(screen.getByRole('group', { name: /Place a, rated 4.5/ })).toBeInTheDocument()
    expect(screen.getAllByText('Thai').length).toBeGreaterThan(0)
    expect(screen.getByText('★ 4.5')).toBeInTheDocument()
    expect(screen.getByText('$$')).toBeInTheDocument()
  })

  it('works with OpenStreetMap data (no rating or price)', () => {
    setup({ queue: [r('z', { rating: null, price_level: null, cuisine: null })] })
    expect(screen.getByRole('group', { name: 'Place z' })).toBeInTheDocument()
    expect(screen.queryByText(/★/)).toBeNull()
  })

  it('Like and Pass vote on the top card', async () => {
    const p = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Like' }))
    expect(p.onVote).toHaveBeenCalledWith('a', true)
    await userEvent.click(screen.getByRole('button', { name: 'Pass' }))
    expect(p.onVote).toHaveBeenLastCalledWith('a', false)
  })

  it('supports arrow keys', async () => {
    const p = setup()
    await userEvent.keyboard('{ArrowRight}')
    expect(p.onVote).toHaveBeenCalledWith('a', true)
    await userEvent.keyboard('{ArrowLeft}')
    expect(p.onVote).toHaveBeenLastCalledWith('a', false)
  })

  it('ignores keys while an overlay is open', async () => {
    const p = setup({ keyboard: false })
    await userEvent.keyboard('{ArrowRight}')
    expect(p.onVote).not.toHaveBeenCalled()
  })

  it('undo is disabled until there is something to undo', async () => {
    const p = setup({ canUndo: true })
    await userEvent.click(screen.getByRole('button', { name: 'Undo last swipe' }))
    expect(p.onUndo).toHaveBeenCalled()
  })

  it('disables undo when history is empty', () => {
    setup({ canUndo: false })
    expect(screen.getByRole('button', { name: 'Undo last swipe' })).toBeDisabled()
  })

  it('offers a wider search when the deck is empty', async () => {
    const p = setup({ queue: [] })
    expect(screen.getByRole('button', { name: 'Like' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /wider area/i }))
    expect(p.onLoadMore).toHaveBeenCalled()
  })

  it('draws a gradient card with the first letter instead of a photo', () => {
    setup()
    expect(document.querySelector('img')).toBeNull()
    expect(document.querySelector('.noimg-fill')).not.toBeNull()
    expect(document.querySelector('.monogram')?.textContent).toBe('P')
  })
})
