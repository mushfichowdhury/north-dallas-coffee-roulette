import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useReducer } from 'react'
import { initialState, reduce, type Action, type State } from '../app/state'
import type { Shop } from '../domain/types'
import { makeShop } from '../test/makeShop'
import { FilterScreen } from './FilterScreen'

let actions: Action[]
let latest: State

function show(shops: Shop[], state: Partial<State> = {}) {
  actions = []
  const start: State = {
    ...initialState, screen: 'filter', place: { kind: 'cities', ids: ['plano'] }, shops, loaded: ['plano'], ...state,
  }
  function Harness() {
    const [current, dispatch] = useReducer(reduce, start)
    latest = current
    return <FilterScreen state={current} dispatch={(a) => { actions.push(a); dispatch(a) }} />
  }
  return render(<Harness />)
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const heading = () => screen.getByRole('heading', { level: 1 })
const rows = () => screen.queryAllByRole('listitem')
const openSheet = () => { fireEvent.click(button(/^All filters/)); return within(screen.getByRole('dialog')) }

afterEach(() => vi.useRealTimers())

test('offers every filter choice; distance waits for a location', () => {
  show([makeShop()])
  const sheet = openSheet()
  const choices = (group: string) =>
    [...sheet.getByRole('group', { name: group }).querySelectorAll('label')].map((l) => l.textContent)
  expect(choices('Chains')).toEqual(['Show all', 'No chains'])
  expect(choices('Rating')).toEqual(['Any', '4.0+', '4.3+', '4.5+', '4.7+'])
  expect(choices('Reviews')).toEqual(['Any', '50+', '200+', '500+'])
  expect(choices('Price')).toEqual(['$', '$$', '$$$', '$$$$'])
  expect(choices('Open')).toEqual(['Any time', 'Open now', 'Open for another hour'])
  expect(choices('Distance')).toEqual(['Any', '1 mile', '3 miles', '5 miles', '10 miles'])
  expect(choices('Good to have')).toEqual([
    'Outdoor seating', 'Dogs allowed', 'Good for groups', 'Parking', 'Restroom', 'Live music', 'Breakfast', 'Dine-in',
  ])
  expect(sheet.getByRole('group', { name: 'Distance' })).toBeDisabled()
  expect(sheet.getByRole('button', { name: 'Share location' })).toBeInTheDocument()
})

test('distance works once location is shared', () => {
  show([makeShop({ id: 'near' }), makeShop({ id: 'far', location: { lat: 33.3, lng: -96.7 } })], { here: { lat: 33.02, lng: -96.7 } })
  fireEvent.click(openSheet().getByLabelText('3 miles'))
  expect(heading()).toHaveTextContent('1 shop matches')
})

test('the count and the lock button change together', () => {
  show([makeShop({ id: 'a', rating: 4.8 }), makeShop({ id: 'b', rating: 4.6 }), makeShop({ id: 'c', rating: 4.1 })])
  expect(heading()).toHaveTextContent('3 shops match')
  expect(button('Lock in 3 shops')).toBeInTheDocument()
  fireEvent.click(document.querySelector('[name="quick-4.5"]')!)
  expect(heading()).toHaveTextContent('2 shops match')
  fireEvent.click(button('Lock in 2 shops'))
  expect(latest.screen).toBe('spin')
  expect(latest.locked.map((s) => s.id)).toEqual(['a', 'b'])
})

test('a single match is offered directly', () => {
  show([makeShop()])
  fireEvent.click(button('Go with this one'))
  expect(latest.screen).toBe('result')
})

test('unknown details are marked, and Confirmed only hides them', () => {
  const vague = makeShop({ id: 'vague', price: null, amenities: { ...makeShop().amenities, outdoorSeating: null } })
  show([vague, makeShop({ id: 'sure' })], { filters: { ...initialState.filters, amenities: ['outdoorSeating'] } })
  const row = screen.getByText('Shop vague').closest('li')!
  expect(row).toHaveTextContent(/Price \?unknown/)
  expect(row).toHaveTextContent(/Outdoor seating \?unknown/)
  fireEvent.click(openSheet().getByLabelText(/Confirmed only/))
  expect(screen.queryByText('Shop vague')).toBeNull()
  expect(screen.getByText('Shop sure')).toBeInTheDocument()
})

test('branches of one chain are told apart by address', () => {
  show([makeShop({ id: 'a', name: 'Chain', address: '1 Elm St, Plano, TX 75023' }), makeShop({ id: 'b', name: 'Chain', address: '2 Oak St, Plano, TX 75024' })])
  expect(rows()[0]).toHaveTextContent('1 Elm St, Plano')
  expect(rows()[1]).toHaveTextContent('2 Oak St, Plano')
  expect(button('Remove Chain, 1 Elm St, Plano')).toBeInTheDocument()
})

test('removing moves focus to the next shop, and Restore brings everything back', () => {
  show([makeShop({ id: 'a' }), makeShop({ id: 'b' })])
  fireEvent.click(button(/Remove Shop a/))
  expect(rows()).toHaveLength(1)
  expect(button(/Remove Shop b/)).toHaveFocus()
  fireEvent.click(button(/Remove Shop b/))
  expect(heading()).toHaveFocus()
  expect(screen.getByText('You removed every shop.')).toBeInTheDocument()
  fireEvent.click(button('Restore 2 shops'))
  expect(rows()).toHaveLength(2)
})

test('no matches offers to drop the filter that hides the most', () => {
  show([makeShop({ rating: 4 })], { filters: { ...initialState.filters, minRating: 4.7 } })
  expect(heading()).toHaveTextContent('No shops match')
  fireEvent.click(button('Remove the rating filter'))
  expect(rows()).toHaveLength(1)
})

test('no matches with no single culprit offers to clear everything', () => {
  show([makeShop({ rating: 4, reviewCount: 10 })], { filters: { ...initialState.filters, minRating: 4.7, minReviews: 500 } })
  fireEvent.click(button('Clear all filters'))
  expect(rows()).toHaveLength(1)
})

test('shows progress while cities load', () => {
  show([], { place: { kind: 'cities', ids: ['plano', 'frisco'] }, loaded: [], loading: ['plano', 'frisco'] })
  expect(heading()).toHaveTextContent('Finding coffee')
  expect(screen.getByText('Searching Plano and Frisco.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Lock in/ })).toBeNull()
})

test('a city that failed can be retried while the rest stay usable', () => {
  show([makeShop()], { place: { kind: 'cities', ids: ['plano', 'frisco'] }, failed: ['frisco'], loadError: 'google_failed' })
  expect(screen.getByText("Couldn't load Frisco.")).toBeInTheDocument()
  expect(rows()).toHaveLength(1)
  fireEvent.click(button('Try again'))
  expect(latest.loading).toEqual(['frisco'])
})

test.each([
  ['google_failed', "Couldn't load shops", true],
  ['daily_limit', "We've used today's searches. Try again tomorrow.", false],
] as const)('when everything fails with %s it says so', (loadError, message, canRetry) => {
  show([], { loaded: [], failed: ['plano'], loadError })
  expect(screen.getAllByText(new RegExp(message.replace('.', '\\.')))[0]).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Try again' }) !== null).toBe(canRetry)
})

test('says when a list may be cut short', () => {
  show([makeShop()], { incomplete: ['plano'] })
  expect(screen.getByText(/Google limits each search, so a few shops may be missing/)).toBeInTheDocument()
})

test('explains coming back after ruling out every shop', () => {
  show([makeShop()], { notice: 'none_left' })
  expect(screen.getByText('That was the last shop on your shortlist. Pick a new one.')).toBeInTheDocument()
})

test('near me with nothing nearby points to the cities', () => {
  show([], { place: { kind: 'near', here: { lat: 40, lng: -90 } }, loaded: ['near'] })
  expect(screen.getByText('None of our cities have a coffee shop within 5 miles of you.')).toBeInTheDocument()
  fireEvent.click(button('Pick a city'))
  expect(latest.screen).toBe('cities')
})

test('open now keeps up with the clock without another request', () => {
  vi.useFakeTimers({ now: new Date('2026-12-26T22:59:30Z') })
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher)
  show([makeShop({ hours: [{ open: '2026-12-26T14:00:00Z', close: '2026-12-26T23:00:00Z' }] })], { filters: { ...initialState.filters, open: 'now' } })
  expect(rows()[0]).toHaveTextContent('Open until 5 PM')
  act(() => void vi.advanceTimersByTime(60_000))
  expect(rows()).toHaveLength(0)
  expect(fetcher).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})

test('credits Google for live results only', () => {
  const { unmount } = show([makeShop()])
  expect(screen.getByText('Google Maps')).toBeInTheDocument()
  unmount()
  show([makeShop()], { sample: true })
  expect(screen.queryByText('Google Maps')).toBeNull()
})

test('chains start hidden, local shops with several locations stay, and one tap shows everything', () => {
  const local = ['a', 'b', 'c', 'd'].map((id) => makeShop({ id, name: 'Lemma Coffee' }))
  show([...local, makeShop({ id: 'dunkin', name: "Dunkin'" })])
  const quick = document.querySelector('[name=quick-chains]')!
  expect(quick).toBeChecked()
  expect(rows()).toHaveLength(4)
  expect(screen.queryByText("Dunkin'")).toBeNull()
  expect(button('All filters (2)')).toBeInTheDocument()
  fireEvent.click(quick)
  expect(rows()).toHaveLength(5)
  expect(screen.getByText("Dunkin'")).toBeInTheDocument()
})

test('when every match is a chain it offers to show chains again', () => {
  show([makeShop({ name: "Dunkin'" })])
  fireEvent.click(button('Remove the "no chains" filter'))
  expect(rows()).toHaveLength(1)
})

test('starts with shops rated 4.0 and up, and one tap brings back the rest', () => {
  show([makeShop({ id: 'low', rating: 3.9 }), makeShop({ id: 'ok', rating: 4 }), makeShop({ id: 'new', rating: null })])
  const quick = document.querySelector('[name="quick-4"]')!
  expect(quick).toBeChecked()
  expect(screen.queryByText('Shop low')).toBeNull()
  expect(screen.getByText('Shop ok')).toBeInTheDocument()
  expect(screen.getByText('Shop new').closest('li')).toHaveTextContent(/Rating \?unknown/)
  fireEvent.click(quick)
  expect(screen.getByText('Shop low')).toBeInTheDocument()
})
