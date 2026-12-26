import { CITIES } from './cities.js'
import type { Shop } from './types.js'

const MAX_CHARS = 16

const shorten = (text: string) => (text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS - 1).trimEnd()}…` : text)

function wrap(name: string): string[] {
  const words = name.split(/\s+/)
  let first = words.shift()!
  while (words.length > 0 && `${first} ${words[0]}`.length <= MAX_CHARS) first += ` ${words.shift()}`
  return [first, words.join(' ')].filter(Boolean).map(shorten)
}

/** One or two short lines per shop, telling same-named branches apart. */
export function wheelLabels(shops: Shop[]): string[][] {
  return shops.map((shop) => {
    const twins = shops.filter((s) => s.name === shop.name)
    if (twins.length === 1) return wrap(shop.name)
    const cityIsEnough = twins.filter((s) => s.city === shop.city).length === 1
    const place = cityIsEnough ? CITIES.find((c) => c.id === shop.city)!.name : shop.address.split(',')[0]
    return [shop.name, place].map(shorten)
  })
}
