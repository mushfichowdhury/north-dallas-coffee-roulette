import { makeShop } from '../test/makeShop'
import { drawShop, landingRotation, secureRandomInt, sliceColors } from './draw'

const shopList = (n: number) => Array.from({ length: n }, (_, i) => makeShop({ id: String(i) }))

/** mulberry32: repeatable, so the odds test can't fail by chance. */
function seeded(seed: number) {
  return (max: number) => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * max)
  }
}

test.each([2, 5, 12, 23])('every one of %i shops wins equally often', (n) => {
  const shops = shopList(n)
  const random = seeded(42)
  const draws = n * 2000
  const counts = new Map<string, number>()
  for (let i = 0; i < draws; i++) {
    const { id } = drawShop(shops, random).winner
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  expect(counts.size).toBe(n)
  for (const count of counts.values()) expect(Math.abs(count / draws - 1 / n)).toBeLessThan(0.25 / n)
})

test.each([2, 5, 12, 23])('the wheel for %i shops holds the winner and no repeats', (n) => {
  const random = seeded(7)
  for (let i = 0; i < 200; i++) {
    const d = drawShop(shopList(n), random)
    expect(d.wheel).toHaveLength(Math.min(n, 12))
    expect(new Set(d.wheel.map((s) => s.id)).size).toBe(d.wheel.length)
    expect(d.wheel[d.winnerIndex]).toBe(d.winner)
  }
})

test('the winner is not stuck in one wheel position', () => {
  const random = seeded(3)
  const spots = new Set(Array.from({ length: 300 }, () => drawShop(shopList(23), random).winnerIndex))
  expect(spots.size).toBe(12)
})

test('drawing needs at least two shops', () => {
  expect(() => drawShop(shopList(1))).toThrow(RangeError)
})

test('the secure generator stays in range and reaches every value', () => {
  const seen = new Set(Array.from({ length: 1000 }, () => secureRandomInt(5)))
  expect([...seen].sort()).toEqual([0, 1, 2, 3, 4])
})

test('the wheel always stops with the pointer on the winner', () => {
  for (let count = 2; count <= 12; count++)
    for (let i = 0; i < count; i++)
      for (const current of [0, 1234.5]) {
        const end = landingRotation(current, i, count)
        const pointerAngle = (360 - (end % 360)) % 360
        expect(Math.floor(pointerAngle / (360 / count))).toBe(i)
        expect(end - current).toBeGreaterThanOrEqual(5 * 360)
      }
})

test('no two neighboring slices share a color', () => {
  for (let n = 2; n <= 12; n++) {
    const colors = sliceColors(n)
    expect(colors).toHaveLength(n)
    colors.forEach((color, i) => expect(color).not.toBe(colors[(i + 1) % n]))
  }
})
