import { CITIES } from '../src/domain/cities.js'
import type { Amenity, OpenInterval, Price, Shop } from '../src/domain/types.js'

const NAMES = ['Sample Roasters', 'Sample Porch Coffee', 'Sample Corner Cafe', 'Sample Night Owl']
const STREETS = ['Example Ave', 'Placeholder Ln', 'Demo Pkwy', 'Test Blvd']
const SPOTS = [[0.35, 0.4], [0.6, 0.3], [0.45, 0.65], [0.7, 0.6]]
const AMENITIES: Amenity[] = [
  'outdoorSeating', 'allowsDogs', 'goodForGroups', 'parking', 'restroom', 'liveMusic', 'servesBreakfast', 'dineIn',
]
/** Dallas opening and closing hour; 25 means 1am the next day. */
const HOURS = [[6, 18], [7, 15], [6, 21], [15, 25]]
const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000

/** Made-up hours for a week, using a fixed UTC-6 because samples don't need clock changes. */
function sampleHours(now: Date, [open, close]: number[]): OpenInterval[] {
  const midnight = Math.floor((now.getTime() - 6 * HOUR_MS) / DAY_MS) * DAY_MS + 6 * HOUR_MS
  return Array.from({ length: 8 }, (_, i) => {
    const day = midnight + (i - 1) * DAY_MS
    return { open: new Date(day + open * HOUR_MS).toISOString(), close: new Date(day + close * HOUR_MS).toISOString() }
  })
}

/** Made-up shops, the same every time, covering gaps and edge cases real data has. */
export function sampleShops(now: Date): Shop[] {
  return CITIES.flatMap((city, c) =>
    SPOTS.map(([latShare, lngShare], i): Shop => {
      const n = c * SPOTS.length + i
      const { south, west, north, east } = city.rect
      return {
        id: `sample-${city.id}-${i + 1}`,
        // Plano gets two branches of one "chain".
        name: city.id === 'plano' && i === 2 ? NAMES[0] : NAMES[i],
        city: city.id,
        address: `${100 + n * 37} ${STREETS[i]}, ${city.name}, TX`,
        location: { lat: south + (north - south) * latShare, lng: west + (east - west) * lngShare },
        rating: n % 11 === 7 ? null : Math.round((3.8 + ((n * 7) % 12) / 10) * 10) / 10,
        reviewCount: n % 11 === 7 ? null : 20 + ((n * 137) % 900),
        price: n % 7 === 5 ? null : (((n % 3) + 1) as Price),
        hours: n % 9 === 4 ? null : sampleHours(now, HOURS[i]),
        amenities: Object.fromEntries(
          AMENITIES.map((a, k) => [a, [true, true, null, true, false][(n + k * 2) % 5]]),
        ) as Shop['amenities'],
        mapsUrl: '',
        photo: null,
      }
    }),
  )
}
