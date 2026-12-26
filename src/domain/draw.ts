import type { Shop } from './types.js'

export type RandomInt = (maxExclusive: number) => number
export type Draw = { winner: Shop; wheel: Shop[]; winnerIndex: number }
export type SliceColor = 'rust' | 'gold' | 'sage' | 'brown'

export const MAX_SLICES = 12

export const secureRandomInt: RandomInt = (maxExclusive) => {
  // Reject the uneven tail of the range so every value is equally likely.
  const limit = Math.floor(2 ** 32 / maxExclusive) * maxExclusive
  const buffer = new Uint32Array(1)
  do crypto.getRandomValues(buffer)
  while (buffer[0] >= limit)
  return buffer[0] % maxExclusive
}

function shuffle<T>(items: T[], random: RandomInt): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/**
 * Deals up to 12 shops onto the wheel. A shop's chance of being dealt (12/n) times its chance
 * of then winning (1/12) is 1/n, so every shop on the shortlist has equal odds.
 */
export const dealWheel = (shortlist: Shop[], random: RandomInt = secureRandomInt): Shop[] =>
  shuffle(shortlist, random).slice(0, MAX_SLICES)

/** Picks the winner; the spin only illustrates it. */
export function drawShop(wheel: Shop[], random: RandomInt = secureRandomInt): Draw {
  if (wheel.length < 2) throw new RangeError('A draw needs at least two shops')
  const winnerIndex = random(wheel.length)
  return { winner: wheel[winnerIndex], wheel, winnerIndex }
}

/** The pointer sits at 3 o'clock, where a slice's name reads level. */
const POINTER_ANGLE = 90

/** Slices run clockwise from the top. Returns the wheel's new total rotation in degrees. */
export function landingRotation(current: number, winnerIndex: number, count: number, turns = 5): number {
  const target = POINTER_ANGLE - (winnerIndex + 0.5) * (360 / count)
  const forward = (((target - current) % 360) + 360) % 360
  return current + turns * 360 + forward
}

const CYCLE: SliceColor[] = ['rust', 'gold', 'sage', 'brown']

export function sliceColors(count: number): SliceColor[] {
  const colors = Array.from({ length: count }, (_, i) => CYCLE[i % 4])
  // The last slice touches the first, so it can't also be rust.
  if (count > 1 && count % 4 === 1) colors[count - 1] = 'gold'
  return colors
}
