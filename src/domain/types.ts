export type CityId =
  | 'flower-mound' | 'lewisville' | 'carrollton' | 'the-colony' | 'frisco' | 'plano' | 'addison'
  | 'allen' | 'mckinney' | 'richardson' | 'coppell' | 'farmers-branch' | 'little-elm'

export type Amenity =
  | 'outdoorSeating' | 'allowsDogs' | 'goodForGroups' | 'parking'
  | 'restroom' | 'liveMusic' | 'servesBreakfast' | 'dineIn'

export type LatLng = { lat: number; lng: number }

/** UTC ISO times. `close` is exclusive. */
export type OpenInterval = { open: string; close: string }

export type ShopPhoto = { name: string; authorName: string; authorUrl: string; sourceUrl: string }

export type Price = 1 | 2 | 3 | 4

/** `null` always means "Google doesn't say", never "no". */
export type Shop = {
  id: string
  name: string
  city: CityId
  address: string
  location: LatLng
  rating: number | null
  reviewCount: number | null
  price: Price | null
  hours: OpenInterval[] | null
  amenities: Record<Amenity, boolean | null>
  mapsUrl: string
  photo: ShopPhoto | null
}

export type Filters = {
  minRating: 4.0 | 4.3 | 4.5 | 4.7 | null
  minReviews: 50 | 200 | 500 | null
  prices: Price[]
  open: 'any' | 'now' | 'hour'
  maxMiles: 1 | 3 | 5 | 10 | null
  amenities: Amenity[]
  noChains: boolean
  confirmedOnly: boolean
}

export type Context = {
  now: Date
  here: LatLng | null
  /** IDs from `findChains`. */
  chains?: Set<string>
}
export type FilterKey = Exclude<keyof Filters, 'confirmedOnly'>
export type Sort = 'rating' | 'reviews' | 'distance'

export type ApiErrorCode =
  | 'unauthorized' | 'wrong_passcode' | 'too_many_tries' | 'bad_request'
  | 'daily_limit' | 'google_failed' | 'not_configured'
export type ApiError = { error: ApiErrorCode }
export type SessionInfo = { authed: boolean; sample: boolean }
export type ShopsRequest = { city: CityId } | { near: LatLng }
export type ShopsResponse = { shops: Shop[]; mayBeIncomplete: boolean; sample: boolean }
