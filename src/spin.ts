import { SHOPS, WINNER, type Choice } from './shops'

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
export const dealWheel = (): Choice[] =>
  shuffle([WINNER, ...shuffle(SHOPS).slice(0, SLICES - 1)])

/** Slices run clockwise from the top. The pointer is at 3 o'clock, where a name reads level. */
const POINTER = 90

/** The first slice's name sits level at the pointer. */
export const REST_ANGLE = POINTER - SLICE_DEGREES / 2

export const sliceAt = (angle: number) => Math.floor(((((POINTER - angle) % 360) + 360) % 360) / SLICE_DEGREES)

/** Where to stop so `index` is under the pointer, at a random spot near the slice's middle. */
export function landingAngle(from: number, index: number): number {
  const target = POINTER - (index + 0.3 + Math.random() * 0.4) * SLICE_DEGREES
  return from + 5 * 360 + ((((target - from) % 360) + 360) % 360)
}
