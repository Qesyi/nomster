import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('./lib/env', () => ({ isConfigured: false, DEMO: false, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', SENTRY_DSN: '' }))

import App from './App'

describe('App without configuration', () => {
  it('explains what is missing instead of crashing', () => {
    render(<App />)
    expect(screen.getByText('Setup needed')).toBeInTheDocument()
    expect(screen.getByText('VITE_SUPABASE_URL')).toBeInTheDocument()
  })
})
