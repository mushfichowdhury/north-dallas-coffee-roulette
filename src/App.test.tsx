import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { App } from './App'
import { setReducedMotion } from './setup'
import { SHOPS } from './shops'

beforeEach(() => {
  vi.useFakeTimers()
  setReducedMotion(true)
})
afterEach(() => vi.useRealTimers())

const spin = () => fireEvent.click(screen.getByRole('button', { name: 'Spin' }))
const wait = () => act(() => vi.advanceTimersByTimeAsync(2000))

test('asks the question and lists every shop', () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Where should I get coffee from today?')
  expect(within(screen.getByRole('region', { name: `${SHOPS.length} local shops` })).getAllByRole('listitem')).toHaveLength(SHOPS.length)
})

test('ten spins in a row all say to make it at home', async () => {
  render(<App />)
  spin()
  for (let i = 0; i < 10; i++) {
    await wait()
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading')).toHaveTextContent(/^Make it at home$/)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Spin again' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  }
})

test('a second tap while spinning does nothing, and closing the winner lets you spin again', async () => {
  render(<App />)
  spin()
  expect(screen.getByRole('button', { name: 'Spinning' })).toHaveAttribute('aria-disabled', 'true')
  fireEvent.click(screen.getByRole('button', { name: 'Spinning' }))
  await wait()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(screen.getByRole('button', { name: 'Spin' })).toBeInTheDocument()
})

test('sound can be turned off', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Sound on' }))
  expect(screen.getByRole('button', { name: 'Sound off' })).toBeInTheDocument()
})
