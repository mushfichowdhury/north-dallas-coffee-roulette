import { useEffect, useMemo, useState } from 'react'
import { landingRotation, sliceColors, type Draw } from '../domain/draw'

const CENTER = 200
const FACE = 172
const HUB = 46
const NUMBER_RADIUS = 113
export const SPIN_MS = 4000

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A point at `angle` degrees clockwise from the top. */
function at(angle: number, radius: number) {
  const rad = ((angle - 90) * Math.PI) / 180
  return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) }
}

function slicePath(index: number, count: number) {
  const step = 360 / count
  const from = at(index * step, FACE)
  const to = at((index + 1) * step, FACE)
  return `M${CENTER} ${CENTER}L${from.x} ${from.y}A${FACE} ${FACE} 0 ${step > 180 ? 1 : 0} 1 ${to.x} ${to.y}Z`
}

type Props = { count: number; draw: Draw | null; onLanded: () => void }

export function Wheel({ count, draw, onLanded }: Props) {
  const [landed, setLanded] = useState(false)
  const reduced = useMemo(prefersReducedMotion, [draw])
  const colors = sliceColors(count)
  const step = 360 / count

  useEffect(() => {
    if (!draw) return setLanded(false)
    const timer = setTimeout(() => {
      setLanded(true)
      onLanded()
    }, reduced ? 300 : SPIN_MS)
    return () => clearTimeout(timer)
    // Only a new draw may restart the clock.
  }, [draw])

  return (
    <svg viewBox="0 0 400 418" className="block w-full" aria-hidden="true">
      <g transform="translate(0 18)">
        <g
          data-testid="wheel-face"
          style={{
            transformOrigin: `${CENTER}px ${CENTER}px`,
            transform: `rotate(${draw ? landingRotation(0, draw.winnerIndex, count) : 0}deg)`,
            transition: draw && !reduced ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.12, 1)` : 'none',
          }}
        >
          <circle cx={CENTER} cy={CENTER} r="198" className="fill-brown" />
          {Array.from({ length: 24 }, (_, i) => {
            const bulb = at(i * 15 + 7.5, 187)
            return <circle key={i} cx={bulb.x} cy={bulb.y} r="4.5" className="fill-gold" />
          })}
          <circle cx={CENTER} cy={CENTER} r={FACE + 5} className="fill-cream" />
          {colors.map((color, i) => (
            <path key={i} d={slicePath(i, count)} className={{ rust: 'fill-rust', gold: 'fill-gold', sage: 'fill-sage', cream: 'fill-cream' }[color]} />
          ))}
          {colors.map((_, i) => {
            const edge = at(i * step, FACE)
            const line = { x1: CENTER, y1: CENTER, x2: edge.x, y2: edge.y }
            return (
              <g key={i}>
                <line {...line} className="stroke-cream" strokeWidth="8" />
                <line {...line} className="stroke-brown" strokeWidth="2.5" />
              </g>
            )
          })}
          {colors.map((color, i) => {
            const middle = (i + 0.5) * step
            const spot = at(middle, NUMBER_RADIUS)
            return (
              <g key={i} transform={`rotate(${middle} ${spot.x} ${spot.y})`} className={color === 'rust' ? 'fill-white' : 'fill-brown'}>
                <text
                  x={spot.x} y={spot.y} textAnchor="middle" dominantBaseline="central"
                  className="font-sign font-bold" fontSize={count > 8 ? 33 : 48}
                >
                  {i + 1}
                </text>
                {/* As on pool balls, an underline tells 6 from 9 when both are present. */}
                {count >= 9 && (i === 5 || i === 8) && (
                  <rect data-underline x={spot.x - 10} y={spot.y + 14} width="20" height="3.5" rx="1.75" />
                )}
              </g>
            )
          })}
          {/* The hub is a cup of coffee seen from above. */}
          <circle cx={CENTER} cy={CENTER} r={HUB + 9} className="fill-brown" />
          <circle cx={CENTER} cy={CENTER} r={HUB + 6} className="fill-cream" />
          <rect x={CENTER + 26} y={CENTER - 7} width="22" height="14" rx="7" className="fill-white stroke-brown" strokeWidth="3" />
          <circle cx={CENTER} cy={CENTER} r="32" className="fill-white stroke-brown" strokeWidth="3" />
          <circle cx={CENTER} cy={CENTER} r="24" className="fill-brown" />
          <path
            d={`M${CENTER - 13} ${CENTER + 3}c3 -13 20 -16 24 -5c3 8 -7 14 -14 10c-5 -3 -2 -10 4 -8`}
            className="fill-none stroke-gold" strokeWidth="3.5" strokeLinecap="round"
          />
        </g>
        {/* Spoon pointer: the tip of the bowl points at the winning slice. */}
        <g className={landed ? 'fill-gold' : 'fill-rust'}>
          <path
            d="M200 64C185 64 178 51 178 39C178 25 187 17 196 13L195 -8Q195 -15 200 -15Q205 -15 205 -8L204 13C213 17 222 25 222 39C222 51 215 64 200 64Z"
            className="stroke-cream" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke"
          />
          <ellipse cx="200" cy="40" rx="14" ry="17" className={`fill-none ${landed ? 'stroke-brown' : 'stroke-white'}`} strokeWidth="2.5" />
        </g>
      </g>
    </svg>
  )
}
