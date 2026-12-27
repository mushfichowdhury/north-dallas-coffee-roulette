import { CITIES, rectAround, searchRects, splitRect } from './cities'
import { milesBetween } from './filters'

test('covers the 13 cities with at most 87 requests', () => {
  expect(CITIES.map((c) => c.name)).toEqual([
    'Addison', 'Allen', 'Carrollton', 'Coppell', 'Farmers Branch', 'Flower Mound', 'Frisco',
    'Lewisville', 'Little Elm', 'McKinney', 'Plano', 'Richardson', 'The Colony',
  ])
  expect(CITIES.flatMap(searchRects).length * 3).toBe(87)
})

test('splitting covers the original rectangle exactly', () => {
  const rect = { south: 32, west: -97, north: 33, east: -96 }
  expect(splitRect(rect, 2, 2)).toEqual([
    { south: 32, west: -97, north: 32.5, east: -96.5 },
    { south: 32, west: -96.5, north: 32.5, east: -96 },
    { south: 32.5, west: -97, north: 33, east: -96.5 },
    { south: 32.5, west: -96.5, north: 33, east: -96 },
  ])
})

test('a rectangle around a point reaches the asked distance each way', () => {
  const here = { lat: 33, lng: -96.8 }
  const r = rectAround(here, 5)
  expect(milesBetween(here, { lat: r.north, lng: here.lng })).toBeCloseTo(5, 1)
  expect(milesBetween(here, { lat: here.lat, lng: r.west })).toBeCloseTo(5, 1)
})

test('a city searched in two parts is cut across its longer side', () => {
  const parts = (id: string) => searchRects(CITIES.find((c) => c.id === id)!)
  const [south, north] = parts('carrollton') // taller than wide
  expect(parts('carrollton')).toHaveLength(2)
  expect([south.north, south.west]).toEqual([north.south, north.west])
  const [west, east] = parts('flower-mound') // wider than tall
  expect(parts('flower-mound')).toHaveLength(2)
  expect([west.east, west.south]).toEqual([east.west, east.south])
})
