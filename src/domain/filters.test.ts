import { makeShop } from '../test/makeShop'
import { filterShops, milesBetween, mostRestrictive, NO_FILTERS, sortShops } from './filters'
import type { Amenity, Context, Filters, Shop } from './types'

const now = new Date('2026-12-26T18:00:00Z')
const plano = { lat: 33.02, lng: -96.7 }
const c: Context = { now, here: null }
const ids = (f: Partial<Filters>, shops: Shop[], ctx: Partial<Context> = {}) =>
  filterShops(shops, { ...NO_FILTERS, ...f }, { ...c, ...ctx }).map((s) => s.id)
const having = (id: string, a: Partial<Record<Amenity, boolean | null>>) =>
  makeShop({ id, amenities: { ...makeShop().amenities, ...a } })
const closing = (id: string, close: string) =>
  makeShop({ id, hours: [{ open: '2026-12-26T12:00:00Z', close }] })

test('no filters keeps everything', () => {
  expect(ids({}, [makeShop({ id: 'a' }), makeShop({ id: 'b', rating: null })])).toEqual(['a', 'b'])
})

test('minimum rating keeps unknown ratings unless confirmed only', () => {
  const shops = [makeShop({ id: 'r44', rating: 4.4 }), makeShop({ id: 'r45', rating: 4.5 }), makeShop({ id: 'rNull', rating: null })]
  expect(ids({ minRating: 4.5 }, shops)).toEqual(['r45', 'rNull'])
  expect(ids({ minRating: 4.5, confirmedOnly: true }, shops)).toEqual(['r45'])
})

test('minimum reviews includes the boundary', () => {
  expect(ids({ minReviews: 50 }, [makeShop({ id: 'n49', reviewCount: 49 }), makeShop({ id: 'n50', reviewCount: 50 })])).toEqual(['n50'])
})

test('several prices match any of them', () => {
  const shops = ([1, 2, 3] as const).map((price) => makeShop({ id: `p${price}`, price }))
  expect(ids({ prices: [1, 3] }, shops)).toEqual(['p1', 'p3'])
})

test('open now and open for an hour', () => {
  const shops = [closing('closed', '2026-12-26T18:00:00Z'), closing('soon', '2026-12-26T18:59:00Z'), closing('later', '2026-12-26T19:00:00Z'), makeShop({ id: 'unknown' })]
  expect(ids({ open: 'now' }, shops)).toEqual(['soon', 'later', 'unknown'])
  expect(ids({ open: 'hour' }, shops)).toEqual(['later', 'unknown'])
  expect(ids({ open: 'hour', confirmedOnly: true }, shops)).toEqual(['later'])
})

test('an amenity Google denies is hidden; an unanswered one stays', () => {
  const shops = [having('dogYes', {}), having('dogNo', { allowsDogs: false }), having('dogUnknown', { allowsDogs: null })]
  expect(ids({ amenities: ['allowsDogs'] }, shops)).toEqual(['dogYes', 'dogUnknown'])
  expect(ids({ amenities: ['allowsDogs'], confirmedOnly: true }, shops)).toEqual(['dogYes'])
})

test('every chosen amenity must match', () => {
  expect(ids({ amenities: ['allowsDogs', 'parking'] }, [having('dogYesParkingNo', { parking: false })])).toEqual([])
})

test('confirmed only does nothing until a filter needs the detail', () => {
  expect(ids({ confirmedOnly: true }, [makeShop({ id: 'a', rating: null })])).toEqual(['a'])
})

test('distance applies only when we know where you are', () => {
  const far = makeShop({ id: 'far', location: { lat: 33.15, lng: -96.82 } })
  expect(ids({ maxMiles: 1 }, [far])).toEqual(['far'])
  expect(ids({ maxMiles: 1 }, [far], { here: plano })).toEqual([])
  expect(ids({ maxMiles: 1 }, [makeShop({ id: 'here' })], { here: plano })).toEqual(['here'])
})

test('one degree of latitude is about 69 miles', () => {
  expect(milesBetween({ lat: 33, lng: -96 }, { lat: 34, lng: -96 })).toBeCloseTo(69.1, 0)
})

test('sorting puts unknowns last and breaks ties by name', () => {
  const shops = [
    makeShop({ id: 'x', name: 'X', rating: null, reviewCount: 500 }),
    makeShop({ id: 'b', name: 'B', rating: 4.8, reviewCount: null, location: { lat: 33.1, lng: -96.7 } }),
    makeShop({ id: 'a', name: 'A', rating: 4.8, reviewCount: 10, location: { lat: 33.05, lng: -96.7 } }),
  ]
  const order = (s: 'rating' | 'reviews' | 'distance') => sortShops(shops, s, { now, here: plano }).map((x) => x.id)
  expect(order('rating')).toEqual(['a', 'b', 'x'])
  expect(order('reviews')).toEqual(['x', 'a', 'b'])
  expect(order('distance')).toEqual(['x', 'a', 'b'])
  expect(shops[0].id).toBe('x')
})

test('names the one filter whose removal helps most', () => {
  const shops = [makeShop({ rating: 4.0 })]
  expect(mostRestrictive(shops, { ...NO_FILTERS, minRating: 4.7, minReviews: 50 }, c)).toBe('minRating')
  expect(mostRestrictive([], { ...NO_FILTERS, minRating: 4.7 }, c)).toBeNull()
  expect(mostRestrictive([makeShop({ rating: 4, price: 1 })], { ...NO_FILTERS, minRating: 4.7, prices: [2] }, c)).toBeNull()
})
