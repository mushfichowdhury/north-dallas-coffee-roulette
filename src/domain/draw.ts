import type { Shop } from './types.js'

export type RandomInt = (maxExclusive: number) => number
export type Draw = { winner: Shop; wheel: Shop[]; winnerIndex: number }
export type SliceColor = 'rust' | 'gold' | 'sage' | 'cream'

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

/** Picks the winner from the whole shortlist first; the wheel only illustrates it. */
export function drawShop(shortlist: Shop[], random: RandomInt = secureRandomInt): Draw {
  if (shortlist.length < 2) throw new RangeError('A draw needs at least two shops')
  const winner = shortlist[random(shortlist.length)]
  const others = shuffle(shortlist.filter((s) => s !== winner), random).slice(0, MAX_SLICES - 1)
  const wheel = shuffle([winner, ...others], random)
  return { winner, wheel, winnerIndex: wheel.indexOf(winner) }
}

/** Slice 0 starts at the top and slices run clockwise. Returns the wheel's new total rotation in degrees. */
export function landingRotation(current: number, winnerIndex: number, count: number, turns = 5): number {
  const target = 360 - (winnerIndex + 0.5) * (360 / count)
  const forward = (((target - current) % 360) + 360) % 360
  return current + turns * 360 + forward
}

const CYCLE: SliceColor[] = ['rust', 'gold', 'sage', 'cream']

export function sliceColors(count: number): SliceColor[] {
  const colors = Array.from({ length: count }, (_, i) => CYCLE[i % 4])
  // The last slice touches the first, so it can't also be rust.
  if (count > 1 && count % 4 === 1) colors[count - 1] = 'gold'
  return colors
}
