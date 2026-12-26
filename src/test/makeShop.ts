import type { Shop } from '../domain/types'

export function makeShop(overrides: Partial<Shop> = {}): Shop {
  const id = overrides.id ?? 'shop'
  return {
    id,
    name: `Shop ${id}`,
    city: 'plano',
    address: `${id} Main St, Plano, TX`,
    location: { lat: 33.02, lng: -96.7 },
    rating: 4.5,
    reviewCount: 100,
    price: 2,
    hours: null,
    amenities: {
      outdoorSeating: true, allowsDogs: true, goodForGroups: true, parking: true,
      restroom: true, liveMusic: true, servesBreakfast: true, dineIn: true,
    },
    mapsUrl: 'https://maps.google.com/?cid=1',
    photo: null,
    ...overrides,
  }
}
