import { act, renderHook, waitFor } from '@testing-library/react'
import { StrictMode, useReducer } from 'react'
import { NO_FILTERS } from '../domain/filters'
import type { CityId } from '../domain/types'
import { makeShop } from '../test/makeShop'
import { initialState, reduce } from './state'
import { useShops } from './useShops'

type Call = { city: CityId; reply: (status: number, body: unknown) => Promise<void> }
let calls: Call[]

beforeEach(() => {
  calls = []
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) =>
    new Promise<Response>((resolve) => {
      calls.push({
        city: JSON.parse(init.body as string).city ?? 'near',
        reply: (status, body) => act(async () => resolve(Response.json(body, { status }))),
      })
    }))
})
afterEach(() => vi.unstubAllGlobals())

const setup = () =>
  renderHook(() => {
    const [state, dispatch] = useReducer(reduce, initialState)
    return { state, dispatch, ...useShops(state, dispatch) }
  }, { wrapper: StrictMode })
const ok = (id: string) => ({ shops: [makeShop({ id })], mayBeIncomplete: false, sample: false })
type Hook = ReturnType<typeof setup>
const choose = (h: Hook, ...ids: CityId[]) =>
  act(async () => h.result.current.dispatch({ type: 'choosePlace', place: { kind: 'cities', ids } }))
const shopIds = (h: Hook) => h.result.current.state.shops.map((s) => s.id)

test('loads three cities at a time, showing each as it arrives', async () => {
  const h = setup()
  await choose(h, 'plano', 'allen', 'frisco', 'coppell')
  expect(calls.map((c) => c.city)).toEqual(['plano', 'allen', 'frisco'])
  await calls[1].reply(200, ok('x'))
  expect(shopIds(h)).toEqual(['x'])
  await waitFor(() => expect(calls.map((c) => c.city)).toEqual(['plano', 'allen', 'frisco', 'coppell']))
})

test('one failure keeps the rest, and retry asks only for the failed city', async () => {
  const h = setup()
  await choose(h, 'plano', 'allen')
  await calls[0].reply(502, { error: 'google_failed' })
  await calls[1].reply(200, ok('x'))
  expect(h.result.current.state).toMatchObject({ failed: ['plano'], loadError: 'google_failed' })
  expect(shopIds(h)).toEqual(['x'])
  await act(async () => h.result.current.retry())
  expect(calls.slice(2).map((c) => c.city)).toEqual(['plano'])
})

test('the daily limit stops cities that have not started', async () => {
  const h = setup()
  await choose(h, 'plano', 'allen', 'frisco', 'coppell', 'addison')
  await calls[0].reply(429, { error: 'daily_limit' })
  await calls[1].reply(200, ok('x'))
  await calls[2].reply(200, ok('y'))
  expect(calls).toHaveLength(3)
  expect(h.result.current.state).toMatchObject({ loading: [], loadError: 'daily_limit' })
  expect([...h.result.current.state.failed].sort()).toEqual(['addison', 'coppell', 'plano'])
})

test('changing cities drops results still on their way', async () => {
  const h = setup()
  await choose(h, 'plano')
  await choose(h, 'allen')
  await calls[1].reply(200, ok('allen-shop'))
  await calls[0].reply(200, ok('plano-shop'))
  expect(shopIds(h)).toEqual(['allen-shop'])
})

test('an expired session asks for the passcode, then finishes loading', async () => {
  const h = setup()
  await choose(h, 'plano')
  await calls[0].reply(401, { error: 'unauthorized' })
  expect(h.result.current.state.screen).toBe('passcode')
  await act(async () => h.result.current.dispatch({ type: 'signedIn', sample: false }))
  expect(calls.map((c) => c.city)).toEqual(['plano', 'plano'])
  await calls[1].reply(200, ok('x'))
  expect(h.result.current.state.screen).toBe('filter')
  expect(shopIds(h)).toEqual(['x'])
})

test('filtering and changing screens makes no request and stores nothing', async () => {
  const h = setup()
  await choose(h, 'plano')
  await calls[0].reply(200, ok('x'))
  await act(async () => {
    const { dispatch, state } = h.result.current
    dispatch({ type: 'setFilters', filters: { ...NO_FILTERS, minRating: 4.5 } })
    dispatch({ type: 'lockIn', shops: state.shops })
    dispatch({ type: 'goTo', screen: 'filter' })
  })
  expect(calls).toHaveLength(1)
  expect(localStorage).toHaveLength(0)
  expect(sessionStorage).toHaveLength(0)
})

test('a dropped connection is reported as a failure', async () => {
  vi.stubGlobal('fetch', async () => { throw new TypeError('offline') })
  const h = setup()
  await choose(h, 'plano')
  await waitFor(() => expect(h.result.current.state).toMatchObject({ failed: ['plano'], loadError: 'google_failed' }))
})
