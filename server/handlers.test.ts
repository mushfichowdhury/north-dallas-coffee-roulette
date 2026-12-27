// @vitest-environment node
import { handlePhoto, handleShops } from './handlers.js'
import { createSession, type Env } from './session.js'

const env: Env = { GOOGLE_PLACES_KEY: 'very-secret-key', APP_PASSCODE: 'beans', SESSION_SECRET: 'secret' }
const cookie = () => createSession('secret', new Date()).split(';')[0]
const ask = (body: unknown, signedIn = true) =>
  new Request('https://app.test/api/shops', {
    method: 'POST', body: JSON.stringify(body), headers: signedIn ? { cookie: cookie() } : {},
  })
const place = (id: string, city: string, latitude = 33.02, longitude = -96.7) => ({
  id, rating: 4.5, displayName: { text: id }, formattedAddress: `${id} St`, location: { latitude, longitude },
  addressComponents: [{ longText: city, types: ['locality'] }], types: ['coffee_shop'], googleMapsUri: 'https://maps.google.com',
})
const google = (body: unknown, status = 200) => vi.fn<typeof fetch>(async () => Response.json(body, { status }))

test('a city search returns only that city', async () => {
  const res = await handleShops(ask({ city: 'plano' }), env, google({ places: [place('a', 'Plano'), place('b', 'Allen')] }))
  expect(res.status).toBe(200)
  expect(res.headers.get('cache-control')).toBe('no-store')
  const body = await res.json()
  expect(body.shops.map((s: { id: string }) => s.id)).toEqual(['a'])
  expect(body).toMatchObject({ mayBeIncomplete: false, sample: false })
})

test('near me keeps listed cities within five miles', async () => {
  const places = [place('close', 'Plano'), place('listed', 'Allen', 33.05), place('far', 'Plano', 33.12), place('dallas', 'Dallas')]
  const res = await handleShops(ask({ near: { lat: 33.02, lng: -96.7 } }), env, google({ places }))
  expect((await res.json()).shops.map((s: { id: string }) => s.id)).toEqual(['close', 'listed'])
})

test('near me far from every city spends no requests', async () => {
  const fetcher = google({})
  const res = await handleShops(ask({ near: { lat: 40.7, lng: -74 } }), env, fetcher)
  expect(await res.json()).toEqual({ shops: [], mayBeIncomplete: false, sample: false })
  expect(fetcher).not.toHaveBeenCalled()
})

test('without a passcode Google is never contacted', async () => {
  const fetcher = google({})
  expect((await handleShops(ask({ city: 'plano' }, false), env, fetcher)).status).toBe(401)
  expect((await handlePhoto(new Request('https://app.test/api/photo?name=places/a/photos/b'), env, fetcher)).status).toBe(401)
  expect(fetcher).not.toHaveBeenCalled()
})

test.each([{}, null, { city: 'dallas' }, { city: 'toString' }, { near: { lat: 91, lng: 0 } }, { near: { lat: '33', lng: -96 } }, { near: null }])(
  'rejects a bad request: %o', async (body) => {
    const fetcher = google({})
    expect((await handleShops(ask(body), env, fetcher)).status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
  })

test('failures are reported without leaking the key', async () => {
  const day = { error: { details: [{ metadata: { quota_limit: 'RequestsPerDay' } }] } }
  const limited = await handleShops(ask({ city: 'allen' }), env, google(day, 429))
  expect(limited.status).toBe(429)
  expect(await limited.json()).toEqual({ error: 'daily_limit' })
  const broken = await handleShops(ask({ city: 'allen' }), env, google({ error: { message: 'bad very-secret-key' } }, 403))
  expect(broken.status).toBe(502)
  expect(await broken.text()).not.toContain('very-secret-key')
})

const photo = (name: string) =>
  new Request(`https://app.test/api/photo?name=${encodeURIComponent(name)}`, { headers: { cookie: cookie() } })

test('a photo request returns a link without the key', async () => {
  const fetcher = google({ photoUri: 'https://lh3.googleusercontent.com/x' })
  const res = await handlePhoto(photo('places/ab-1/photos/c_2'), env, fetcher)
  expect(await res.json()).toEqual({ url: 'https://lh3.googleusercontent.com/x' })
  expect(fetcher.mock.calls[0][0]).toBe(
    'https://places.googleapis.com/v1/places/ab-1/photos/c_2/media?maxWidthPx=800&skipHttpRedirect=true')
})

test.each(['', 'places/a/photos/../../x', 'https://evil.test', 'places/a/photos/b?x=1'])('refuses photo name "%s"', async (name) => {
  const fetcher = google({})
  expect((await handlePhoto(photo(name), env, fetcher)).status).toBe(400)
  expect(fetcher).not.toHaveBeenCalled()
})

test('shops below 4.0, or without a rating, never leave the server', async () => {
  const rated = (id: string, rating?: number) => ({
    id, displayName: { text: id }, types: ['coffee_shop'], location: { latitude: 32.95, longitude: -96.83 }, rating,
    addressComponents: [{ longText: 'Addison', types: ['locality'] }],
  })
  const google = async () => Response.json({ places: [rated('low', 3.9), rated('ok', 4), rated('new'), rated('top', 4.9)] })
  const env = { GOOGLE_PLACES_KEY: 'k', APP_PASSCODE: 'p', SESSION_SECRET: 's' }
  const cookie = createSession('s', new Date()).split(';')[0]
  const post = (headers = {}) => new Request('https://app.test/api/shops', { method: 'POST', headers, body: JSON.stringify({ city: 'addison' }) })
  const live = await (await handleShops(post({ cookie }), env, google)).json()
  expect(live.shops.map((s: { id: string }) => s.id)).toEqual(['ok', 'top'])
  const sample = await (await handleShops(post(), {})).json()
  expect(sample.shops.length).toBeGreaterThan(0)
  expect(sample.shops.every((s: { rating: number | null }) => s.rating !== null && s.rating >= 4)).toBe(true)
})
