import { CITIES, type Rect } from '../src/domain/cities.js'
import type { Amenity, OpenInterval, Price, Shop, ShopPhoto } from '../src/domain/types.js'

const API = 'https://places.googleapis.com/v1'
const PAGE_SIZE = 20
const MAX_PAGES = 3
const TIMEOUT_MS = 8000

type Point = { date?: { year: number; month: number; day: number }; hour?: number; minute?: number }
type Photo = {
  name: string
  googleMapsUri?: string
  authorAttributions?: { displayName?: string; uri?: string }[]
}
type SimpleAmenity = Exclude<Amenity, 'parking'>

export type GooglePlace = {
  id: string
  displayName?: { text: string }
  formattedAddress?: string
  addressComponents?: { longText?: string; types?: string[] }[]
  location?: { latitude: number; longitude: number }
  types?: string[]
  primaryType?: string
  businessStatus?: string
  rating?: number
  userRatingCount?: number
  priceLevel?: string
  currentOpeningHours?: { periods?: { open: Point; close?: Point }[] }
  parkingOptions?: Record<string, boolean>
  googleMapsUri?: string
  photos?: Photo[]
} & Partial<Record<SimpleAmenity, boolean>>

const SIMPLE_AMENITIES: SimpleAmenity[] = [
  'outdoorSeating', 'allowsDogs', 'goodForGroups', 'restroom', 'liveMusic', 'servesBreakfast', 'dineIn',
]

const FIELD_MASK = [
  'nextPageToken',
  ...[
    'id', 'displayName', 'formattedAddress', 'addressComponents', 'location', 'types', 'primaryType',
    'businessStatus', 'rating', 'userRatingCount', 'priceLevel', 'currentOpeningHours', 'parkingOptions',
    'googleMapsUri', 'photos', ...SIMPLE_AMENITIES,
  ].map((field) => `places.${field}`),
].join(',')

export class GoogleError extends Error {
  constructor(readonly code: 'daily_limit' | 'google_failed') {
    super(code)
  }
}

/** Never puts Google's reply or the key in the error. */
async function callGoogle<T>(url: string, key: string, init: RequestInit, fetcher: typeof fetch): Promise<T> {
  try {
    const res = await fetcher(url, {
      ...init,
      headers: { ...init.headers, 'X-Goog-Api-Key': key },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (res.ok) return (await res.json()) as T
    const perDay = res.status === 429 && /per\s?day/i.test(await res.text())
    throw new GoogleError(perDay ? 'daily_limit' : 'google_failed')
  } catch (e) {
    throw e instanceof GoogleError ? e : new GoogleError('google_failed')
  }
}

async function searchRect(rect: Rect, key: string, fetcher: typeof fetch): Promise<GooglePlace[]> {
  const query = {
    textQuery: 'coffee shop',
    pageSize: PAGE_SIZE,
    regionCode: 'US',
    locationRestriction: {
      rectangle: {
        low: { latitude: rect.south, longitude: rect.west },
        high: { latitude: rect.north, longitude: rect.east },
      },
    },
  }
  const places: GooglePlace[] = []
  let pageToken: string | undefined
  for (let page = 0; page < MAX_PAGES; page++) {
    const reply: { places?: GooglePlace[]; nextPageToken?: string } = await callGoogle(
      `${API}/places:searchText`,
      key,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-FieldMask': FIELD_MASK },
        body: JSON.stringify({ ...query, pageToken }),
      },
      fetcher,
    )
    places.push(...(reply.places ?? []))
    pageToken = reply.nextPageToken
    if (!pageToken) break
  }
  return places
}

export async function searchGoogle(rects: Rect[], key: string, fetcher: typeof fetch = fetch) {
  const lists = await Promise.all(rects.map((rect) => searchRect(rect, key, fetcher)))
  const byId = new Map(lists.flat().map((p) => [p.id, p]))
  return { places: [...byId.values()], mayBeIncomplete: lists.some((l) => l.length >= PAGE_SIZE * MAX_PAGES) }
}

export async function photoUrl(name: string, key: string, fetcher: typeof fetch = fetch): Promise<string> {
  const url = `${API}/${name}/media?maxWidthPx=800&skipHttpRedirect=true`
  const { photoUri } = await callGoogle<{ photoUri?: string }>(url, key, {}, fetcher)
  if (!photoUri) throw new GoogleError('google_failed')
  return photoUri
}

const COFFEE_TYPES = ['coffee_shop', 'coffee_roastery', 'coffee_stand', 'cafe']
const EXCLUDED_TYPES = ['internet_cafe', 'cafeteria']
const PRICES: Record<string, Price> = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
}

const dallasClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
})

function dallasOffset(utc: number): number {
  const part = Object.fromEntries(dallasClock.formatToParts(utc).map((p) => [p.type, Number(p.value)]))
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second) - utc
}

function dallasToUtc(p: Point): number | null {
  if (!p.date) return null
  const wall = Date.UTC(p.date.year, p.date.month - 1, p.date.day, p.hour ?? 0, p.minute ?? 0)
  // The second pass corrects times close to a clock change.
  return wall - dallasOffset(wall - dallasOffset(wall))
}

const DAY_MS = 24 * 60 * 60 * 1000
const WEEK_MS = 7 * DAY_MS

function toHours(place: GooglePlace): OpenInterval[] | null {
  const periods = place.currentOpeningHours?.periods
  if (!periods) return null
  return periods.flatMap((p) => {
    // Always-open places have one period with no closing time, which may come without a date.
    const open = dallasToUtc(p.open) ?? (p.close ? null : Date.now() - DAY_MS)
    if (open === null) return []
    const close = p.close ? dallasToUtc(p.close) : open + WEEK_MS
    return close === null ? [] : [{ open: new Date(open).toISOString(), close: new Date(close).toISOString() }]
  })
}

function toPhoto(place: GooglePlace): ShopPhoto | null {
  const photo = place.photos?.[0]
  const author = photo?.authorAttributions?.[0]
  if (!photo || !author?.displayName) return null
  const sourceUrl = photo.googleMapsUri ?? place.googleMapsUri ?? ''
  return {
    name: photo.name,
    authorName: author.displayName,
    authorUrl: author.uri?.replace(/^\/\//, 'https://') ?? sourceUrl,
    sourceUrl,
  }
}

function toParking(options: Record<string, boolean> = {}): boolean | null {
  const answers = Object.values(options)
  return answers.length > 0 ? answers.includes(true) : null
}

/** Google files some coffee shops under restaurants or bakeries, so a coffee name counts there too. */
function servesCoffee({ types = [], displayName }: GooglePlace): boolean {
  if (types.some((t) => COFFEE_TYPES.includes(t))) return true
  const servesFood = types.some((t) => t === 'bakery' || t.endsWith('restaurant'))
  return servesFood && /\b(coffee|espresso)\b/i.test(displayName?.text ?? '')
}

export function toShop(p: GooglePlace): Shop | null {
  const cityName = p.addressComponents?.find((c) => c.types?.includes('locality'))?.longText?.toLowerCase()
  const city = CITIES.find((c) => c.name.toLowerCase() === cityName)
  const isCoffee = servesCoffee(p) && !EXCLUDED_TYPES.includes(p.primaryType ?? '')
  const isOpen = !p.businessStatus || p.businessStatus === 'OPERATIONAL'
  if (!city || !isCoffee || !isOpen || !p.location || !p.displayName) return null
  const amenities = Object.fromEntries(SIMPLE_AMENITIES.map((a) => [a, p[a] ?? null]))
  return {
    id: p.id,
    name: p.displayName.text,
    city: city.id,
    address: (p.formattedAddress ?? city.name).replace(/, USA$/, ''),
    location: { lat: p.location.latitude, lng: p.location.longitude },
    rating: p.rating ?? null,
    reviewCount: p.userRatingCount ?? null,
    price: PRICES[p.priceLevel ?? ''] ?? null,
    hours: toHours(p),
    amenities: { ...amenities, parking: toParking(p.parkingOptions) } as Shop['amenities'],
    mapsUrl: p.googleMapsUri ?? '',
    photo: toPhoto(p),
  }
}
