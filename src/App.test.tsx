import { act, fireEvent, render, screen } from '@testing-library/react'
import { App } from './App'

const answer = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => Response.json(body, { status })))
afterEach(() => { vi.unstubAllGlobals(); location.hash = '' })

test('a new visitor sees the passcode screen', async () => {
  answer(200, { authed: false, sample: false })
  render(<App />)
  expect(await screen.findByLabelText('Passcode')).toBeInTheDocument()
  expect(screen.queryByText(/Sample data/)).toBeNull()
})

test('a returning visitor goes straight to the cities, with sample data labeled', async () => {
  answer(200, { authed: true, sample: true })
  render(<App />)
  expect(await screen.findByRole('button', { name: 'Find coffee' })).toBeInTheDocument()
  expect(screen.getByText('Sample data. These shops are made up.')).toBeInTheDocument()
})

test('a missing setting is explained; other failures offer a retry', async () => {
  answer(500, { error: 'not_configured' })
  const { unmount } = render(<App />)
  expect(await screen.findByText(/passcode isn't set up/i)).toBeInTheDocument()
  unmount()
  answer(502, { error: 'google_failed' })
  render(<App />)
  const retry = await screen.findByRole('button', { name: 'Try again' })
  answer(200, { authed: true, sample: false })
  fireEvent.click(retry)
  expect(await screen.findByRole('button', { name: 'Find coffee' })).toBeInTheDocument()
})

test('the privacy page opens without a passcode', async () => {
  answer(200, { authed: false, sample: false })
  render(<App />)
  await screen.findByLabelText('Passcode')
  act(() => { location.hash = '#privacy'; window.dispatchEvent(new HashChangeEvent('hashchange')) })
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Privacy and terms')
  expect(screen.getByRole('link', { name: /Google Maps.*terms/i })).toHaveAttribute('href', 'https://maps.google.com/help/terms_maps/')
  expect(screen.getByRole('link', { name: /Google's privacy policy/i })).toHaveAttribute('href', 'https://policies.google.com/privacy')
})
