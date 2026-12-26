import { NO_FILTERS } from '../domain/filters'
import { makeShop } from '../test/makeShop'
import { initialState, reduce, type Action, type State } from './state'

const run = (actions: Action[], from: State = initialState) => actions.reduce(reduce, from)
const [a, b, c] = ['a', 'b', 'c'].map((id) => makeShop({ id }))
const drawOf = (winner = a, wheel = [a, b, c]) => ({ winner, wheel, winnerIndex: wheel.indexOf(winner) })
const res = (shops = [a], mayBeIncomplete = false) => ({ shops, mayBeIncomplete, sample: false })
const chosen = (...ids: ('plano' | 'allen' | 'frisco')[]): Action => ({ type: 'choosePlace', place: { kind: 'cities', ids } })

test('signing in leads to the city choice', () => {
  expect(run([{ type: 'signedIn', sample: true }])).toMatchObject({ screen: 'cities', sample: true })
})

test('choosing cities starts loading them', () => {
  expect(run([chosen('plano', 'allen')])).toMatchObject({ screen: 'filter', loading: ['plano', 'allen'], shops: [] })
})

test('results add up without duplicates', () => {
  const s = run([chosen('plano', 'allen'), { type: 'loaded', key: 'plano', res: res([a, b]) }, { type: 'loaded', key: 'allen', res: res([b, c], true) }])
  expect(s.shops.map((x) => x.id)).toEqual(['a', 'b', 'c'])
  expect(s).toMatchObject({ loading: [], incomplete: ['allen'] })
})

test('late results from an earlier choice are ignored', () => {
  const s = run([chosen('plano'), chosen('allen'), { type: 'loaded', key: 'plano', res: res() }, { type: 'loadFailed', key: 'plano', error: 'google_failed' }])
  expect(s).toMatchObject({ shops: [], loading: ['allen'], failed: [], loadError: null })
})

test('adding a city keeps the ones already loaded; dropping one removes its shops', () => {
  const loaded = run([chosen('plano'), { type: 'loaded', key: 'plano', res: res([a]) }])
  expect(run([chosen('plano', 'frisco')], loaded)).toMatchObject({ shops: [a], loading: ['frisco'] })
  expect(run([chosen('frisco')], loaded)).toMatchObject({ shops: [], loading: ['frisco'] })
})

test('retry asks again only for what failed', () => {
  const s = run([chosen('plano', 'allen'), { type: 'loaded', key: 'plano', res: res() }, { type: 'loadFailed', key: 'allen', error: 'google_failed' }])
  expect(s).toMatchObject({ failed: ['allen'], loadError: 'google_failed', shops: [a] })
  const again = run([{ type: 'retry' }], s)
  expect(again).toMatchObject({ failed: [], loading: ['allen'], loadError: null, shops: [a] })
  expect(again.search).not.toBe(s.search)
})

test('an expired session resumes with choices intact', () => {
  const filters = { ...NO_FILTERS, minRating: 4.5 as const }
  const before = run([chosen('plano', 'allen'), { type: 'loaded', key: 'plano', res: res() }, { type: 'setFilters', filters }, { type: 'remove', id: 'a' }])
  const expired = run([{ type: 'sessionExpired' }], before)
  expect(expired.screen).toBe('passcode')
  const back = run([{ type: 'signedIn', sample: false }], expired)
  expect(back).toMatchObject({ screen: 'filter', place: before.place, filters, removed: ['a'], loading: ['allen'], shops: [a] })
  expect(back.search).not.toBe(before.search)
})

test('near me remembers where you are', () => {
  const here = { lat: 33, lng: -96.7 }
  expect(run([{ type: 'choosePlace', place: { kind: 'near', here } }])).toMatchObject({ here, loading: ['near'] })
})

test('removing and restoring shops', () => {
  const s = run([{ type: 'remove', id: 'a' }, { type: 'remove', id: 'b' }])
  expect(s.removed).toEqual(['a', 'b'])
  expect(run([{ type: 'restoreAll' }], s).removed).toEqual([])
})

test('two or more shops go to the wheel; one is offered directly; none does nothing', () => {
  expect(run([{ type: 'lockIn', shops: [a, b] }])).toMatchObject({ screen: 'spin', locked: [a, b], draw: null, autoSpin: false })
  expect(run([{ type: 'lockIn', shops: [a] }])).toMatchObject({ screen: 'result', draw: { winner: a, wheel: [a], winnerIndex: 0 } })
  expect(run([{ type: 'lockIn', shops: [] }])).toBe(initialState)
})

test('a second spin cannot replace the first', () => {
  const s = run([{ type: 'lockIn', shops: [a, b, c] }, { type: 'spin', draw: drawOf(a) }, { type: 'spin', draw: drawOf(b) }])
  expect(s.draw!.winner).toBe(a)
  expect(run([{ type: 'reveal' }], s).screen).toBe('result')
})

test('spin again keeps the shortlist and spins straight away', () => {
  const s = run([{ type: 'lockIn', shops: [a, b] }, { type: 'spin', draw: drawOf(a, [a, b]) }, { type: 'reveal' }, { type: 'spinAgain' }])
  expect(s).toMatchObject({ screen: 'spin', locked: [a, b], draw: null, autoSpin: true })
})

test('"not this one" works down to the last shop and then back to filters', () => {
  const won = run([{ type: 'lockIn', shops: [a, b, c] }, { type: 'spin', draw: drawOf(a) }, { type: 'reveal' }])
  const two = run([{ type: 'notThisOne' }], won)
  expect(two).toMatchObject({ screen: 'spin', locked: [b, c], draw: null, autoSpin: true })
  const one = run([{ type: 'spin', draw: drawOf(b, [b, c]) }, { type: 'reveal' }, { type: 'notThisOne' }], two)
  expect(one).toMatchObject({ screen: 'result', locked: [c], draw: { winner: c } })
  const none = run([{ type: 'notThisOne' }], one)
  expect(none).toMatchObject({ screen: 'filter', locked: [], draw: null, notice: 'none_left' })
  expect(run([{ type: 'setFilters', filters: NO_FILTERS }], none).notice).toBeNull()
})
