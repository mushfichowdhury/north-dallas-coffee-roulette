// @vitest-environment node
import { CITIES } from '../src/domain/cities.js'
import { handleShops } from './handlers.js'
import { sampleShops } from './sample.js'

const now = new Date('2026-12-26T18:00:00Z')
const shops = sampleShops(now)
const ask = (body: unknown) => new Request('https://app.test/api/shops', { method: 'POST', body: JSON.stringify(body) })

test('every city has four sample shops inside its bounds, all clearly named', () => {
  for (const { id, rect } of CITIES) {
    const here = shops.filter((s) => s.city === id)
    expect(here).toHaveLength(4)
    for (const { location: l } of here)
      expect(l.lat > rect.south && l.lat < rect.north && l.lng > rect.west && l.lng < rect.east).toBe(true)
  }
  expect(shops.every((s) => s.name.startsWith('Sample'))).toBe(true)
  expect(new Set(shops.map((s) => s.id)).size).toBe(52)
})

test('includes the awkward cases the app must handle', () => {
  expect(shops.some((s) => s.rating === null)).toBe(true)
  expect(shops.some((s) => s.price === null)).toBe(true)
  expect(shops.some((s) => s.hours === null)).toBe(true)
  expect(shops.some((s) => Object.values(s.amenities).includes(null))).toBe(true)
  expect(shops.some((s) => Object.values(s.amenities).includes(false))).toBe(true)
  // Dallas midnight on 27 December is 06:00 UTC.
  expect(shops.some((s) => s.hours?.some((h) => h.open < '2026-12-27T06:00' && h.close > '2026-12-27T06:00'))).toBe(true)
  const plano = shops.filter((s) => s.city === 'plano')
  const twins = plano.filter((s) => s.name === plano[0].name)
  expect(twins).toHaveLength(2)
  expect(twins[0].address).not.toBe(twins[1].address)
})

test('without a key the shops route serves samples and never calls Google', async () => {
  const fetcher = vi.fn<typeof fetch>()
  const city = await (await handleShops(ask({ city: 'frisco' }), {}, fetcher)).json()
  expect(city).toMatchObject({ sample: true, mayBeIncomplete: false })
  expect(city.shops).toHaveLength(3) // the fourth is rated below 4.0
  const near = await (await handleShops(ask({ near: { lat: 33.06, lng: -96.74 } }), {}, fetcher)).json()
  expect(near.shops.length).toBeGreaterThan(0)
  expect(fetcher).not.toHaveBeenCalled()
})
