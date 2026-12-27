import { searchRects, type City } from '../src/domain/cities.js'
import { isChain } from '../src/domain/chains.js'
import { isListed, isTopRated } from '../src/domain/rating.js'
import type { Shop } from '../src/domain/types.js'
import { searchGoogle, toShop } from './google.js'

/** Runs one city's real search and returns only counts, so no Google content is kept or shown. */
export async function checkCity(city: City, key: string, fetcher: typeof fetch = fetch) {
  let requests = 0
  const counted: typeof fetch = (...args) => {
    requests++
    return fetcher(...args)
  }
  const rects = searchRects(city)
  const { places, mayBeIncomplete } = await searchGoogle(rects, key, counted)
  const shops = places.map(toShop).filter((s): s is Shop => s?.city === city.id && isListed(s))
  return {
    city: city.id,
    listed: shops.length,
    topRated: shops.filter(isTopRated).length,
    withoutChains: shops.filter((s) => !isChain(s.name)).length,
    requests,
    rectangles: rects.length,
    hitLimit: mayBeIncomplete,
  }
}
