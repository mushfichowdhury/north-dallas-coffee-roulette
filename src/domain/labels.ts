import { CITIES } from './cities.js'
import type { CityId, Shop } from './types.js'

const MAX_CHARS = 25

const shorten = (text: string) => (text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS - 1).trimEnd()}…` : text)

export const cityName = (id: CityId) => CITIES.find((c) => c.id === id)!.name

/** What fits on a slice: the name, plus the city, or the street when name and city both repeat. */
export function wheelLabels(shops: Shop[]): { name: string; place: string }[] {
  return shops.map((shop) => {
    const repeats = shops.filter((s) => s.name === shop.name && s.city === shop.city).length > 1
    return { name: shorten(shop.name), place: shorten(repeats ? shop.address.split(',')[0] : cityName(shop.city)) }
  })
}
