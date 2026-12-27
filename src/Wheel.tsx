import { useEffect, useRef } from 'react'
import type { Choice } from './shops'
import { SLICE_DEGREES, sliceAt } from './spin'

export const SPIN_MS = 4600
/** Few frames and big pixels, so it moves like an old console. */
const FRAME_MS = 45
const PIXELS = 148

type Rgb = [number, number, number]
const NIGHT: Rgb = [20, 16, 51]
const SLICE: Rgb[] = [[255, 92, 138], [255, 214, 64], [64, 224, 208], [76, 60, 196]]
const INK = ['#141033', '#141033', '#141033', '#ffffff']
const RIM: Rgb = [255, 255, 255]

/** Draws the wheel pixel by pixel; the browser then scales it up without smoothing. */
function drawFace(canvas: HTMLCanvasElement, angle: number) {
  const context = canvas.getContext('2d')
  if (!context) return
  const image = context.createImageData(PIXELS, PIXELS)
  const middle = PIXELS / 2
  for (let y = 0; y < PIXELS; y++) {
    for (let x = 0; x < PIXELS; x++) {
      const dx = x + 0.5 - middle
      const dy = y + 0.5 - middle
      const distance = Math.hypot(dx, dy)
      if (distance > middle) continue
      const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI - angle
      const turn = ((degrees % 360) + 360) % 360
      let color = SLICE[Math.floor(turn / SLICE_DEGREES) % SLICE.length]
      if (distance > middle - 2) color = NIGHT
      else if (distance > middle - 5) color = Math.floor(turn / 7.5) % 2 ? RIM : SLICE[0]
      else if (distance > middle - 6 || distance < 11) color = NIGHT
      image.data.set([...color, 255], (y * PIXELS + x) * 4)
    }
  }
  context.putImageData(image, 0, 0)
}

/** Fits a name between the rim and the center; each VT323 letter is 0.4 of the font size wide. */
const nameSize = (name: string) => Math.min(19, 134 / (0.4 * name.length))

type Props = { shops: Choice[]; from: number; to: number | null; onTick: () => void; onLanded: () => void }

/** A dial with its center on the screen's left edge, so only the right half shows. Rests at `from`; when `to` is set, spins there and reports back. */
export function Wheel({ shops, from, to, onTick, onLanded }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const names = useRef<SVGGElement>(null)

  useEffect(() => {
    const show = (angle: number) => {
      drawFace(canvas.current!, angle)
      names.current!.setAttribute('transform', `rotate(${angle} 200 200)`)
    }
    show(from)
    if (to === null) return
    const finish = () => {
      show(to)
      onLanded()
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = setTimeout(finish, 400)
      return () => clearTimeout(timer)
    }
    const start = performance.now()
    let slice = sliceAt(from)
    const timer = setInterval(() => {
      const progress = Math.min((performance.now() - start) / SPIN_MS, 1)
      if (progress === 1) {
        clearInterval(timer)
        return finish()
      }
      const angle = from + (to - from) * (1 - (1 - progress) ** 3.4)
      show(angle)
      if (sliceAt(angle) !== slice) onTick()
      slice = sliceAt(angle)
    }, FRAME_MS)
    return () => clearInterval(timer)
    // The callbacks change on every render, but only a new spin may restart the clock.
  }, [shops, from, to])

  return (
    <div data-testid="wheel" className="dial" aria-hidden="true">
      <canvas ref={canvas} width={PIXELS} height={PIXELS} className="absolute inset-0 size-full [image-rendering:pixelated]" />
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full">
        <g ref={names}>
          {shops.map((shop, i) => (
            <text
              key={`${shop.name}, ${shop.city}`}
              transform={`rotate(${(i + 0.5) * SLICE_DEGREES - 90} 200 200)`}
              x="374" y="206" textAnchor="end" fontSize={nameSize(shop.name)} fill={INK[i % INK.length]}
            >
              {shop.name}
            </text>
          ))}
        </g>
      </svg>
      <svg data-testid="pointer" viewBox="0 0 8 9" shapeRendering="crispEdges" className="absolute top-1/2 left-[calc(100%-1.1rem)] w-12 -translate-y-1/2">
        <path d="M8 0v9h-3v-1h-2v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1v-1h2v-1z" className="fill-night" />
        <path d="M7 1v7h-2v-1h-2v-1h-1v-1h-1v-1h1v-1h1v-1h2v-1z" className="fill-white" />
      </svg>
    </div>
  )
}
