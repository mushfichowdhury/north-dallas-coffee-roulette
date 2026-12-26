import { act, fireEvent, render, screen } from '@testing-library/react'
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
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('23 shops, equal odds')
  expect(screen.getByText('12 of 23 on this wheel, dealt at random')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(12)
})

test('the names on the wheel do not change when it spins', () => {
  const { container } = show(shops(23))
  const names = () => [...container.querySelectorAll('svg text')].map((t) => t.textContent)
  const before = names()
  expect(before).toHaveLength(12)
  expect(before[0]).toMatch(/^Shop \d+Plano$/)
  fireEvent.click(spinButton())
  expect(names()).toEqual(before)
})

test('a short list goes on the wheel whole', () => {
  show(shops(5))
  expect(screen.getByText('All 5 are on the wheel')).toBeInTheDocument()
})

test('branches of one chain can be told apart by address', () => {
  show([makeShop({ id: 'a', name: 'Chain', address: '1 Elm St, Plano, TX' }), makeShop({ id: 'b', name: 'Chain', address: '9 Oak St, Allen, TX' })])
  const rows = screen.getAllByRole('listitem').map((row) => row.textContent)
  expect(rows.sort()).toEqual(['Chain1 Elm St, Plano', 'Chain9 Oak St, Allen'])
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

test('the heading becomes the winner once the wheel stops', async () => {
  show(shops(3))
  fireEvent.click(spinButton())
  expect(spinButton()).toHaveTextContent('Spinning')
  await pass(4100)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(current.draw!.winner.name)
  expect(screen.queryByRole('button', { name: /^spin/i })).toBeNull()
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

test('coming back mid-spin keeps the same wheel and winner', async () => {
  const locked = shops(23)
  const wheel = locked.slice(11)
  const draw = { winner: wheel[3], wheel, winnerIndex: 3 }
  render(<SpinScreen state={{ ...initialState, screen: 'spin', locked, draw }} random={random} dispatch={() => {}} />)
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(wheel.map((s) => expect.stringContaining(s.name)))
  await pass(4100)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shop 14')
})
