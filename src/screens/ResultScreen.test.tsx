import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { initialState, type Action, type State } from '../app/state'
import type { Shop } from '../domain/types'
import { makeShop } from '../test/makeShop'
import { ResultScreen } from './ResultScreen'

const dispatch = vi.fn<(a: Action) => void>()
const photo = { name: 'places/a/photos/b', authorName: 'Pat Lee', authorUrl: 'https://maps.google.com/pat', sourceUrl: 'https://maps.google.com/photo' }
let fetcher: ReturnType<typeof vi.fn>

const show = async (winner: Shop, state: Partial<State> = {}) => {
  const locked = state.locked ?? [winner, makeShop({ id: 'other' })]
  render(
    <StrictMode>
      <ResultScreen state={{ ...initialState, screen: 'result', locked, draw: { winner, wheel: locked, winnerIndex: 0 }, ...state }} dispatch={dispatch} />
    </StrictMode>,
  )
  await act(async () => { await new Promise((r) => setTimeout(r)) })
}
const detail = (term: string) => screen.getByText(term, { selector: 'dt' }).nextElementSibling

beforeEach(() => {
  dispatch.mockClear()
  fetcher = vi.fn(async () => Response.json({ url: 'https://lh3.googleusercontent.com/x' }))
  vi.stubGlobal('fetch', fetcher)
})
afterEach(() => vi.unstubAllGlobals())

test('shows the winner and its details, and focuses its name', async () => {
  await show(makeShop({ id: 'a', name: 'Blue Cup', address: '1 Elm St, Plano, TX 75023', rating: 4.7, reviewCount: 1234, price: 2, hours: [{ open: '2020-01-01T00:00:00Z', close: '2090-01-01T00:00:00Z' }] }))
  const h1 = screen.getByRole('heading', { level: 1 })
  expect(h1).toHaveTextContent('Blue Cup')
  expect(h1).toHaveFocus()
  expect(detail('Rating')).toHaveTextContent('4.7 from 1,234 reviews')
  expect(detail('Price')).toHaveTextContent('$$')
  expect(detail('Today')).toHaveTextContent('Open 24 hours')
  expect(detail('Address')).toHaveTextContent('1 Elm St, Plano, TX 75023')
})

test('missing details say so', async () => {
  await show(makeShop({ rating: null, reviewCount: null, price: null, hours: null }))
  for (const term of ['Rating', 'Price', 'Today']) expect(detail(term)).toHaveTextContent('Not listed')
})

test('directions go to the exact shop; sample shops have none', async () => {
  await show(makeShop({ id: 'abc', name: 'Cup & Co', address: '1 Elm St, Plano, TX' }))
  expect(screen.getByRole('link', { name: 'Get directions' })).toHaveAttribute(
    'href', 'https://www.google.com/maps/dir/?api=1&destination=Cup+%26+Co%2C+1+Elm+St%2C+Plano%2C+TX&destination_place_id=abc')
  document.body.innerHTML = ''
  await show(makeShop(), { sample: true })
  expect(screen.queryByRole('link', { name: 'Get directions' })).toBeNull()
  expect(screen.getByText('This is a sample shop, so there are no directions.')).toBeInTheDocument()
})

test('spin again and not this one', async () => {
  await show(makeShop({ id: 'a' }))
  fireEvent.click(screen.getByRole('button', { name: 'Spin again' }))
  fireEvent.click(screen.getByRole('button', { name: 'Not this one' }))
  expect(dispatch.mock.calls.map(([a]) => a.type)).toEqual(['spinAgain', 'notThisOne'])
})

test('with one shop left there is nothing to spin', async () => {
  const only = makeShop({ id: 'a' })
  await show(only, { locked: [only] })
  expect(screen.queryByRole('button', { name: 'Spin again' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Not this one' })).toBeInTheDocument()
})

test('one photo request, with the photographer credited', async () => {
  await show(makeShop({ name: 'Blue Cup', photo }))
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('img', { name: 'Blue Cup' })).toHaveAttribute('src', 'https://lh3.googleusercontent.com/x')
  expect(screen.getByRole('link', { name: 'Pat Lee' })).toHaveAttribute('href', photo.authorUrl)
  expect(screen.getByRole('link', { name: 'Google Maps' })).toHaveAttribute('href', photo.sourceUrl)
})

test('a photo that fails leaves everything else alone', async () => {
  fetcher.mockResolvedValue(Response.json({ error: 'google_failed' }, { status: 502 }))
  await show(makeShop({ photo }))
  expect(screen.queryByRole('img')).toBeNull()
  expect(screen.getByRole('link', { name: 'Get directions' })).toBeInTheDocument()
})
