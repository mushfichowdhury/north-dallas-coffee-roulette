// @vitest-environment node
import { GoogleError, searchGoogle, toShop, type GooglePlace } from './google.js'

const rect = { south: 32.9, west: -96.9, north: 33, east: -96.8 }
const place = (over: Partial<GooglePlace> = {}): GooglePlace => ({
  id: 'p1',
  displayName: { text: 'Test Roasters' },
  formattedAddress: '1 Main St, Plano, TX 75023, USA',
  addressComponents: [{ longText: 'Plano', types: ['locality', 'political'] }],
  location: { latitude: 33.02, longitude: -96.7 },
  types: ['coffee_shop', 'food'],
  primaryType: 'coffee_shop',
  businessStatus: 'OPERATIONAL',
  googleMapsUri: 'https://maps.google.com/?cid=1',
  ...over,
})
const many = (n: number, from = 0) => Array.from({ length: n }, (_, i) => place({ id: `p${from + i}` }))
const replies = (...bodies: unknown[]) => {
  const queue = [...bodies]
  return vi.fn<typeof fetch>(async () => Response.json(queue.shift()))
}

test('asks Google for coffee shops in the rectangle, with the key in a header', async () => {
  const fetcher = replies({ places: [place()] })
  await searchGoogle([rect], 'secret', fetcher)
  const [url, init] = fetcher.mock.calls[0]
  expect(url).toBe('https://places.googleapis.com/v1/places:searchText')
  expect(init!.method).toBe('POST')
  expect(JSON.parse(init!.body as string)).toEqual({
    textQuery: 'coffee shop', pageSize: 20, regionCode: 'US',
    locationRestriction: { rectangle: { low: { latitude: 32.9, longitude: -96.9 }, high: { latitude: 33, longitude: -96.8 } } },
  })
  const headers = new Headers(init!.headers)
  expect(headers.get('x-goog-api-key')).toBe('secret')
  expect(headers.get('x-goog-fieldmask')).toContain('places.currentOpeningHours')
})

test('reads at most three pages and says when a list may be cut off', async () => {
  const fetcher = replies(
    { places: many(20), nextPageToken: 'a' },
    { places: many(20, 20), nextPageToken: 'b' },
    { places: many(20, 40), nextPageToken: 'c' },
  )
  const result = await searchGoogle([rect], 'k', fetcher)
  expect(fetcher).toHaveBeenCalledTimes(3)
  expect(JSON.parse(fetcher.mock.calls[1][1]!.body as string)).toMatchObject({ pageToken: 'a', textQuery: 'coffee shop' })
  expect(result.places).toHaveLength(60)
  expect(result.mayBeIncomplete).toBe(true)
})

test('59 results is a complete list', async () => {
  const fetcher = replies({ places: many(20), nextPageToken: 'a' }, { places: many(20, 20), nextPageToken: 'b' }, { places: many(19, 40) })
  expect((await searchGoogle([rect], 'k', fetcher)).mayBeIncomplete).toBe(false)
})

test('a shop found in two rectangles appears once, and an empty reply is fine', async () => {
  const fetcher = replies({ places: [place()] }, { places: [place()] }, {})
  expect((await searchGoogle([rect, rect, rect], 'k', fetcher)).places).toHaveLength(1)
})

test('tells the daily limit apart from other failures', async () => {
  const quota = (limit: string) => vi.fn<typeof fetch>(async () => Response.json(
    { error: { status: 'RESOURCE_EXHAUSTED', details: [{ metadata: { quota_limit: limit } }] } }, { status: 429 }))
  await expect(searchGoogle([rect], 'k', quota('SearchTextRequestPerDayPerProject'))).rejects.toMatchObject({ code: 'daily_limit' })
  await expect(searchGoogle([rect], 'k', quota('SearchTextRequestPerMinutePerProject'))).rejects.toMatchObject({ code: 'google_failed' })
  const offline = vi.fn<typeof fetch>(async () => { throw new TypeError('network') })
  await expect(searchGoogle([rect], 'k', offline)).rejects.toBeInstanceOf(GoogleError)
})

test('maps the basics and leaves missing details unknown', () => {
  expect(toShop(place())).toEqual({
    id: 'p1', name: 'Test Roasters', city: 'plano', address: '1 Main St, Plano, TX 75023',
    location: { lat: 33.02, lng: -96.7 }, rating: null, reviewCount: null, price: null, hours: null,
    amenities: {
      outdoorSeating: null, allowsDogs: null, goodForGroups: null, parking: null,
      restroom: null, liveMusic: null, servesBreakfast: null, dineIn: null,
    },
    mapsUrl: 'https://maps.google.com/?cid=1', photo: null,
  })
})

test.each<[string, Partial<GooglePlace>]>([
  ['closed for good', { businessStatus: 'CLOSED_PERMANENTLY' }],
  ['closed for now', { businessStatus: 'CLOSED_TEMPORARILY' }],
  ['in an unlisted city', { addressComponents: [{ longText: 'Dallas', types: ['locality'] }] }],
  ['without a city', { addressComponents: undefined }],
  ['an internet cafe', { primaryType: 'internet_cafe', types: ['internet_cafe', 'cafe'] }],
  ['a cafeteria', { primaryType: 'cafeteria', types: ['cafeteria', 'cafe'] }],
  ['not a coffee place', { primaryType: 'donut_shop', types: ['donut_shop', 'food'] }],
])('leaves out a place that is %s', (_, over) => {
  expect(toShop(place(over))).toBeNull()
})

test.each(['coffee_shop', 'coffee_roastery', 'coffee_stand', 'cafe'])('keeps type %s', (type) => {
  expect(toShop(place({ types: [type], primaryType: type }))).not.toBeNull()
})

test.each([
  ['PRICE_LEVEL_INEXPENSIVE', 1], ['PRICE_LEVEL_MODERATE', 2], ['PRICE_LEVEL_EXPENSIVE', 3],
  ['PRICE_LEVEL_VERY_EXPENSIVE', 4], ['PRICE_LEVEL_FREE', null],
])('price %s becomes %s', (priceLevel, price) => {
  expect(toShop(place({ priceLevel }))!.price).toBe(price)
})

test('parking is yes if any kind exists, no if all are denied', () => {
  const parking = (parkingOptions: Record<string, boolean>) => toShop(place({ parkingOptions }))!.amenities.parking
  expect(parking({ freeParkingLot: false, paidStreetParking: true })).toBe(true)
  expect(parking({ freeParkingLot: false })).toBe(false)
  expect(parking({})).toBeNull()
})

const point = (month: number, day: number, hour: number, minute = 0) => ({ date: { year: 2027, month, day }, hour, minute })
const hoursOf = (periods: unknown) => toShop(place({ currentOpeningHours: { periods } as never }))!.hours

test('Dallas hours become UTC on both sides of the clock change', () => {
  expect(hoursOf([
    { open: point(3, 13, 7), close: point(3, 13, 18, 30) },
    { open: point(3, 14, 7), close: point(3, 15, 1) },
  ])).toEqual([
    { open: '2027-03-13T13:00:00.000Z', close: '2027-03-14T00:30:00.000Z' },
    { open: '2027-03-14T12:00:00.000Z', close: '2027-03-15T06:00:00.000Z' },
  ])
})

test('a shop open around the clock has one week-long stretch', () => {
  expect(hoursOf([{ open: point(1, 4, 0) }])).toEqual([{ open: '2027-01-04T06:00:00.000Z', close: '2027-01-11T06:00:00.000Z' }])
})

test('a photo is kept only with an author to credit', () => {
  const photo = { name: 'places/p1/photos/x', googleMapsUri: 'https://maps.google.com/photo' }
  expect(toShop(place({ photos: [{ ...photo, authorAttributions: [{ displayName: 'Ann', uri: '//maps.google.com/ann' }] }] }))!.photo)
    .toEqual({ name: photo.name, authorName: 'Ann', authorUrl: 'https://maps.google.com/ann', sourceUrl: photo.googleMapsUri })
  expect(toShop(place({ photos: [photo] }))!.photo).toBeNull()
})

test('a shop that never closes counts as open even if Google sends no date', () => {
  const place = {
    id: 'x', displayName: { text: 'X' }, types: ['coffee_shop'], location: { latitude: 33, longitude: -96.7 },
    addressComponents: [{ longText: 'Plano', types: ['locality'] }],
    currentOpeningHours: { periods: [{ open: { day: 0, hour: 0, minute: 0 } }] },
  }
  const [span] = toShop(place)!.hours!
  expect(Date.parse(span.open)).toBeLessThanOrEqual(Date.now())
  expect(Date.parse(span.close) - Date.now()).toBeGreaterThan(24 * 3_600_000)
})

test('a coffee shop Google labels as a restaurant still counts, going by its name', () => {
  const kept = (name: string, types: string[]) => toShop(place({ displayName: { text: name }, types, primaryType: types[0] })) !== null
  expect(kept('Blue Cup Coffee', ['breakfast_restaurant', 'restaurant', 'food'])).toBe(true)
  expect(kept('Blue Cup Espresso Bar', ['bakery', 'food'])).toBe(true)
  expect(kept('Blue Cup Grill', ['breakfast_restaurant', 'restaurant', 'food'])).toBe(false)
  expect(kept('Blue Cup Coffee', ['wholesaler', 'food'])).toBe(false)
  expect(kept('Blue Cup Coffee', ['internet_cafe', 'restaurant'])).toBe(false)
})
