import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useReducer } from 'react'
import { initialState, reduce, type Action, type State } from '../app/state'
import type { Shop } from '../domain/types'
import { makeShop } from '../test/makeShop'
import { setReducedMotion } from '../test/setup'
import { SpinScreen } from './SpinScreen'

const shops = (n: number) => Array.from({ length: n }, (_, i) => makeShop({ id: `s${i}`, name: `Shop ${i}`, address: `${i} Oak St, Plano, TX` }))
let seen: Action[]
let current: State
const random = vi.fn(() => 0)

function Harness({ locked, autoSpin }: { locked: Shop[]; autoSpin: boolean }) {
  const [state, dispatch] = useReducer(reduce, { ...initialState, screen: 'spin', locked, autoSpin })
  current = state
  return <SpinScreen state={state} random={random} dispatch={(a) => { seen.push(a); dispatch(a) }} />
}
const show = (locked: Shop[], autoSpin = false) => render(<Harness locked={locked} autoSpin={autoSpin} />)
const spinButton = () => screen.getByRole('button', { name: /^spin/i })
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const sent = (type: Action['type']) => seen.filter((a) => a.type === type)

beforeEach(() => {
  vi.useFakeTimers()
  seen = []
  random.mockClear()
  setReducedMotion(false)
})
afterEach(() => vi.useRealTimers())

test('says how many shops are in and that odds are equal', () => {
  show(shops(23))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('23 shops in. Equal odds.')
  expect(screen.getByText('12 of the 23 go on the wheel, picked at random.')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(23)
  fireEvent.click(spinButton())
  expect(screen.getByText('12 of 23 on this wheel')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(12)
})

test('a short list goes on the wheel whole', () => {
  show(shops(5))
  expect(screen.getByText('All 5 are on the wheel')).toBeInTheDocument()
})

test('branches of one chain can be told apart by address', () => {
  show([makeShop({ id: 'a', name: 'Chain', address: '1 Elm St, Plano, TX' }), makeShop({ id: 'b', name: 'Chain', address: '9 Oak St, Allen, TX' })])
  const rows = screen.getAllByRole('listitem')
  expect(within(rows[0]).getByText('1 Elm St, Plano')).toBeInTheDocument()
  expect(within(rows[1]).getByText('9 Oak St, Allen')).toBeInTheDocument()
})

test('a double tap spins once', () => {
  show(shops(3))
  const button = spinButton()
  act(() => { button.click(); button.click() })
  expect(sent('spin')).toHaveLength(1)
  const calls = random.mock.calls.length
  fireEvent.click(button)
  expect(random.mock.calls.length).toBe(calls)
  expect(sent('reveal')).toHaveLength(0)
})

test('the winner is announced only after the wheel stops, then revealed', async () => {
  show(shops(3))
  fireEvent.click(spinButton())
  const status = screen.getByRole('status')
  await pass(3900)
  expect(status).toBeEmptyDOMElement()
  await pass(200)
  expect(status).toHaveTextContent(`${current.draw!.winner.name} wins`)
  expect(sent('reveal')).toHaveLength(0)
  await pass(1500)
  expect(sent('reveal')).toHaveLength(1)
})

test('the button names the winning number once the wheel stops', async () => {
  show(shops(3))
  fireEvent.click(spinButton())
  expect(spinButton()).toHaveTextContent('Spinning')
  await pass(4100)
  expect(screen.getByRole('button', { name: `Number ${current.draw!.winnerIndex + 1}` })).toHaveAttribute('aria-disabled', 'true')
})

test('6 and 9 are underlined so they cannot be mixed up', () => {
  const { container, unmount } = show(shops(12))
  expect(container.querySelectorAll('[data-underline]')).toHaveLength(2)
  unmount()
  expect(show(shops(8)).container.querySelectorAll('[data-underline]')).toHaveLength(0)
})

test('skip reveals at once', () => {
  show(shops(3))
  expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull()
  fireEvent.click(spinButton())
  fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
  expect(sent('reveal')).toHaveLength(1)
})

test('reduced motion shows the winner without a spinning animation', async () => {
  setReducedMotion(true)
  show(shops(3))
  fireEvent.click(spinButton())
  expect(screen.getByTestId('wheel-face')).toHaveStyle({ transition: 'none' })
  await pass(400)
  expect(screen.getByRole('status')).toHaveTextContent('wins')
})

test('spinning again starts by itself', async () => {
  show(shops(3), true)
  await pass(600)
  expect(sent('spin')).toHaveLength(1)
})

test('edit shortlist goes back to the filters', () => {
  show(shops(3))
  fireEvent.click(screen.getByRole('button', { name: 'Edit shortlist' }))
  expect(current).toMatchObject({ screen: 'filter', locked: { length: 3 } })
})
