import { SHOPS, WINNER, type Shop } from './shops'

export const SLICES = 12
export const SLICE_DEGREES = 360 / SLICES

const randomInt = (max: number) => Math.floor(Math.random() * max)

function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** The winner plus 11 random shops, in random order. */
export const dealWheel = (): Shop[] =>
  shuffle([WINNER, ...shuffle(SHOPS.filter((s) => s !== WINNER)).slice(0, SLICES - 1)])

/** Slices run clockwise from the pointer at the top. Returns the slice under it. */
export const sliceAt = (angle: number) => Math.floor((((-angle % 360) + 360) % 360) / SLICE_DEGREES)

/** Where to stop so `index` is under the pointer, at a random spot clear of the slice's edges. */
export function landingAngle(from: number, index: number): number {
  const target = -(index + 0.12 + Math.random() * 0.76) * SLICE_DEGREES
  return from + 5 * 360 + ((((target - from) % 360) + 360) % 360)
}
