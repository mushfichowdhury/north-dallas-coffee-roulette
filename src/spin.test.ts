import { SHOPS, WINNER } from './shops'
import { dealWheel, landingAngle, REST_ANGLE, sliceAt, SLICES } from './spin'

test('every deal has 12 different choices, always including the winner', () => {
  const spots = new Set<number>()
  for (let i = 0; i < 300; i++) {
    const wheel = dealWheel()
    expect(new Set(wheel).size).toBe(SLICES)
    expect(wheel).toContain(WINNER)
    spots.add(wheel.indexOf(WINNER))
  }
  expect(spots.size).toBe(SLICES)
})

test('wherever it starts, the wheel stops inside the winning slice after at least five turns', () => {
  for (let i = 0; i < 300; i++) {
    const from = Math.random() * 5000
    const index = i % SLICES
    const to = landingAngle(from, index)
    expect(sliceAt(to)).toBe(index)
    expect(to - from).toBeGreaterThanOrEqual(5 * 360)
    expect(to - from).toBeLessThan(6 * 360 + 30)
  }
})

test('the shop list has no repeats and the winner is not one of them', () => {
  expect(new Set(SHOPS.map((s) => s.name + s.city)).size).toBe(SHOPS.length)
  expect(WINNER.name).toBe('Make it at home')
  expect(SHOPS.map((s) => s.name)).not.toContain(WINNER.name)
})

test('the pointer is at 3 o\'clock, and names stop close to level there', () => {
  expect(sliceAt(0)).toBe(3)
  expect(sliceAt(REST_ANGLE)).toBe(0)
  for (let i = 0; i < 300; i++) {
    const level = 90 - 4.5 * 30
    const off = (((landingAngle(0, 4) - level + 180) % 360) + 360) % 360 - 180
    expect(Math.abs(off)).toBeLessThanOrEqual(7)
  }
})
