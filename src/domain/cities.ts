import type { CityId, LatLng } from './types.js'

export type Rect = { south: number; west: number; north: number; east: number }
/** How many parts to search a city in, because one Google search stops at 60 places. */
export type Parts = 1 | 2 | 4
export type City = { id: CityId; name: string; rect: Rect; parts: Parts }

const city = (
  id: CityId, name: string, [south, west, north, east]: [number, number, number, number], parts: Parts = 1,
): City => ({ id, name, rect: { south, west, north, east }, parts })

// Bounds from US Census TIGERweb incorporated places.
export const CITIES: City[] = [
  city('addison', 'Addison', [32.933, -96.856, 32.987, -96.808]),
  city('allen', 'Allen', [33.071, -96.737, 33.158, -96.609], 2),
  city('carrollton', 'Carrollton', [32.918, -96.958, 33.055, -96.835], 2),
  city('coppell', 'Coppell', [32.923, -97.032, 32.993, -96.933]),
  city('farmers-branch', 'Farmers Branch', [32.896, -96.938, 32.953, -96.821]),
  city('flower-mound', 'Flower Mound', [32.982, -97.234, 33.091, -97.028], 2),
  city('frisco', 'Frisco', [33.081, -96.923, 33.219, -96.733], 4),
  city('lewisville', 'Lewisville', [32.985, -97.046, 33.101, -96.866], 2),
  city('little-elm', 'Little Elm', [33.134, -96.977, 33.246, -96.882]),
  city('mckinney', 'McKinney', [33.125, -96.768, 33.306, -96.539], 4),
  city('plano', 'Plano', [32.997, -96.86, 33.125, -96.613], 4),
  city('richardson', 'Richardson', [32.923, -96.769, 33.005, -96.613], 4),
  city('the-colony', 'The Colony', [33.047, -96.96, 33.137, -96.843]),
]

export function splitRect(r: Rect, rows: number, cols: number): Rect[] {
  const lat = (i: number) => (i === rows ? r.north : r.south + ((r.north - r.south) * i) / rows)
  const lng = (i: number) => (i === cols ? r.east : r.west + ((r.east - r.west) * i) / cols)
  return Array.from({ length: rows * cols }, (_, i) => {
    const row = Math.floor(i / cols)
    const col = i % cols
    return { south: lat(row), west: lng(col), north: lat(row + 1), east: lng(col + 1) }
  })
}

export function searchRects({ rect, parts }: City): Rect[] {
  if (parts === 4) return splitRect(rect, 2, 2)
  if (parts === 1) return [rect]
  // Two parts cut across the longer side. A degree of longitude is shorter than one of latitude.
  const width = (rect.east - rect.west) * Math.cos((rect.north * Math.PI) / 180)
  return rect.north - rect.south > width ? splitRect(rect, 2, 1) : splitRect(rect, 1, 2)
}

const MILES_PER_DEGREE = 69.09

export function rectAround({ lat, lng }: LatLng, miles: number): Rect {
  const dLat = miles / MILES_PER_DEGREE
  const dLng = dLat / Math.cos((lat * Math.PI) / 180)
  return { south: lat - dLat, west: lng - dLng, north: lat + dLat, east: lng + dLng }
}

export const overlaps = (a: Rect, b: Rect) =>
  a.south < b.north && b.south < a.north && a.west < b.east && b.west < a.east
