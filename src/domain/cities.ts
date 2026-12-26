import type { CityId, LatLng } from './types.js'

export type Rect = { south: number; west: number; north: number; east: number }
/** `grid: 2` splits the city 2 by 2, because one Google search stops at 60 shops. */
export type City = { id: CityId; name: string; rect: Rect; grid: 1 | 2 }

const city = (
  id: CityId, name: string, [south, west, north, east]: [number, number, number, number], grid: 1 | 2 = 1,
): City => ({ id, name, rect: { south, west, north, east }, grid })

// Bounds from US Census TIGERweb incorporated places.
export const CITIES: City[] = [
  city('addison', 'Addison', [32.933, -96.856, 32.987, -96.808]),
  city('allen', 'Allen', [33.071, -96.737, 33.158, -96.609]),
  city('carrollton', 'Carrollton', [32.918, -96.958, 33.055, -96.835]),
  city('coppell', 'Coppell', [32.923, -97.032, 32.993, -96.933]),
  city('farmers-branch', 'Farmers Branch', [32.896, -96.938, 32.953, -96.821]),
  city('flower-mound', 'Flower Mound', [32.982, -97.234, 33.091, -97.028]),
  city('frisco', 'Frisco', [33.081, -96.923, 33.219, -96.733], 2),
  city('lewisville', 'Lewisville', [32.985, -97.046, 33.101, -96.866]),
  city('little-elm', 'Little Elm', [33.134, -96.977, 33.246, -96.882]),
  city('mckinney', 'McKinney', [33.125, -96.768, 33.306, -96.539], 2),
  city('plano', 'Plano', [32.997, -96.86, 33.125, -96.613], 2),
  city('richardson', 'Richardson', [32.923, -96.769, 33.005, -96.613], 2),
  city('the-colony', 'The Colony', [33.047, -96.96, 33.137, -96.843]),
]

export function splitRect(r: Rect, grid: number): Rect[] {
  const lat = (i: number) => (i === grid ? r.north : r.south + ((r.north - r.south) * i) / grid)
  const lng = (i: number) => (i === grid ? r.east : r.west + ((r.east - r.west) * i) / grid)
  return Array.from({ length: grid * grid }, (_, i) => {
    const row = Math.floor(i / grid)
    const col = i % grid
    return { south: lat(row), west: lng(col), north: lat(row + 1), east: lng(col + 1) }
  })
}

export const searchRects = (c: City): Rect[] => splitRect(c.rect, c.grid)

const MILES_PER_DEGREE = 69.09

export function rectAround({ lat, lng }: LatLng, miles: number): Rect {
  const dLat = miles / MILES_PER_DEGREE
  const dLng = dLat / Math.cos((lat * Math.PI) / 180)
  return { south: lat - dLat, west: lng - dLng, north: lat + dLat, east: lng + dLng }
}

export const overlaps = (a: Rect, b: Rect) =>
  a.south < b.north && b.south < a.north && a.west < b.east && b.west < a.east
