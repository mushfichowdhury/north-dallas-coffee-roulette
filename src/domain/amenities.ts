import type { Amenity } from './types.js'

export const AMENITIES: [Amenity, string][] = [
  ['outdoorSeating', 'Outdoor seating'], ['allowsDogs', 'Dogs allowed'], ['goodForGroups', 'Good for groups'],
  ['parking', 'Parking'], ['restroom', 'Restroom'], ['liveMusic', 'Live music'],
  ['servesBreakfast', 'Breakfast'], ['dineIn', 'Dine-in'],
]

export const amenityName = (amenity: Amenity) => AMENITIES.find(([key]) => key === amenity)![1]
