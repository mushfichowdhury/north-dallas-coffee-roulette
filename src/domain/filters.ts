import { isChain } from './chains.js'
import { openStatus, opensForAnother } from './hours.js'
import type { Context, FilterKey, Filters, LatLng, Shop, Sort } from './types.js'

export const NO_FILTERS: Filters = {
  minRating: null, minReviews: null, prices: [], open: 'any', maxMiles: null, amenities: [], noChains: false, confirmedOnly: false,
}

const EARTH_RADIUS_MILES = 3958.8

export function milesBetween(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h))
}

/** true = matches, false = doesn't, null = Google doesn't say. */
type Answer = boolean | null

function answers(shop: Shop, f: Filters, c: Context): Answer[] {
  const result: Answer[] = f.amenities.map((a) => shop.amenities[a])
  const { minRating, minReviews, maxMiles } = f
  if (f.noChains) result.push(!isChain(shop.name))
  if (minRating !== null) result.push(shop.rating === null ? null : shop.rating >= minRating)
  if (minReviews !== null) result.push(shop.reviewCount === null ? null : shop.reviewCount >= minReviews)
  if (f.prices.length > 0) result.push(shop.price === null ? null : f.prices.includes(shop.price))
  if (f.open === 'now') result.push(openStatus(shop, c.now).open)
  if (f.open === 'hour') result.push(opensForAnother(shop, c.now, 60))
  if (maxMiles !== null && c.here) result.push(milesBetween(c.here, shop.location) <= maxMiles)
  return result
}

export function filterShops(shops: Shop[], f: Filters, c: Context): Shop[] {
  return shops.filter((shop) => answers(shop, f, c).every((a) => a ?? !f.confirmedOnly))
}

export function sortShops(shops: Shop[], sort: Sort, c: Context): Shop[] {
  const score = (s: Shop): number => {
    if (sort === 'distance') return c.here ? -milesBetween(c.here, s.location) : 0
    return (sort === 'rating' ? s.rating : s.reviewCount) ?? -1
  }
  return [...shops].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name))
}

const FILTER_KEYS: FilterKey[] = ['minRating', 'minReviews', 'prices', 'open', 'maxMiles', 'amenities', 'noChains']

/** The single filter whose removal brings back the most shops, or null if no single one helps. */
export function mostRestrictive(shops: Shop[], f: Filters, c: Context): FilterKey | null {
  let best: FilterKey | null = null
  let bestCount = filterShops(shops, f, c).length
  for (const key of FILTER_KEYS) {
    const count = filterShops(shops, { ...f, [key]: NO_FILTERS[key] }, c).length
    if (count > bestCount) [best, bestCount] = [key, count]
  }
  return best
}
