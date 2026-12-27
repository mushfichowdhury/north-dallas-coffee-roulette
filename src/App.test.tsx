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

test('asks the question, and keeps every shop in a closed drop-down', () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Where should I get coffee from today?')
  const list = screen.getByText(`All ${SHOPS.length} shops`).closest('details')!
  expect(list).not.toHaveAttribute('open')
  expect(list.querySelectorAll('li')).toHaveLength(SHOPS.length)
})

test('every spin says to make it at home, less patiently each time', async () => {
  render(<App />)
  spin()
  const answers = ['Make it at home', 'Seriously, make it at home', 'Stop spinning. Get the hint. Make it at home']
  for (let i = 0; i < 6; i++) {
    await wait()
    expect(screen.getByText(`Spins ${String(i + 1).padStart(2, '0')}`)).toBeInTheDocument()
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading')).toHaveTextContent(new RegExp(`^${answers[Math.min(i, 2)]}$`))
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
