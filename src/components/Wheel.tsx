import { useEffect, useMemo, useState } from 'react'
import { landingRotation, sliceColors, type Draw, type SliceColor } from '../domain/draw'
import { wheelLabels } from '../domain/labels'
import type { Shop } from '../domain/types'

const CENTER = 200
const FACE = 196
const HUB = 34
const NAME_EDGE = FACE - 18
export const SPIN_MS = 4000

const FILL: Record<SliceColor, string> = { rust: 'fill-rust', gold: 'fill-gold', sage: 'fill-sage', brown: 'fill-brown' }
const INK: Record<SliceColor, string> = { rust: 'fill-white', gold: 'fill-brown', sage: 'fill-brown', brown: 'fill-cream' }

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A slice centered on 3 o'clock, to be turned into place. */
function slicePath(degrees: number) {
  const half = (degrees / 2) * (Math.PI / 180)
  const x = CENTER + FACE * Math.cos(half)
  const dy = FACE * Math.sin(half)
  return `M${CENTER} ${CENTER}L${x} ${CENTER - dy}A${FACE} ${FACE} 0 0 1 ${x} ${CENTER + dy}Z`
}

type Props = { shops: Shop[]; draw: Draw | null; onLanded: () => void }

export function Wheel({ shops, draw, onLanded }: Props) {
  const [landed, setLanded] = useState(false)
  const reduced = useMemo(prefersReducedMotion, [draw])
  const labels = useMemo(() => wheelLabels(shops), [shops])
  const count = shops.length
  const colors = sliceColors(count)
  const fontSize = count > 8 ? 14.5 : 17
  // At rest the first name already reads level at the pointer.
  const rest = landingRotation(0, 0, count, 0)

  useEffect(() => {
    if (!draw) return
    const timer = setTimeout(() => {
      setLanded(true)
      onLanded()
    }, reduced ? 300 : SPIN_MS)
    return () => clearTimeout(timer)
    // Only a new draw may restart the clock.
  }, [draw])

  return (
    <svg viewBox="0 0 416 400" className="block w-full" aria-hidden="true">
      <g
        data-testid="wheel-face"
        style={{
          transformOrigin: `${CENTER}px ${CENTER}px`,
          transform: `rotate(${draw ? landingRotation(rest, draw.winnerIndex, count) : rest}deg)`,
          transition: draw && !reduced ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.12, 1)` : 'none',
        }}
      >
        {shops.map((shop, i) => (
          <g
            key={shop.id}
            transform={`rotate(${(i + 0.5) * (360 / count) - 90} ${CENTER} ${CENTER})`}
            className="transition-opacity duration-300"
            opacity={landed && i !== draw?.winnerIndex ? 0.25 : 1}
          >
            <path d={slicePath(360 / count)} className={`${FILL[colors[i]]} stroke-cream`} strokeWidth="4" strokeLinejoin="round" />
            <text textAnchor="end" className={INK[colors[i]]} fontSize={fontSize} fontWeight="700">
              {labels[i].map((line, l) => (
                <tspan
                  key={l}
                  x={CENTER + NAME_EDGE}
                  y={CENTER + fontSize * (0.34 + (l - (labels[i].length - 1) / 2) * 1.08)}
                  fontWeight={l === 0 ? 700 : 500}
                >
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        ))}
      </g>
      <circle cx={CENTER} cy={CENTER} r={HUB} className="fill-cream" />
      {/* A coffee bean marks the center. */}
      <g transform={`rotate(35 ${CENTER} ${CENTER})`}>
        <ellipse cx={CENTER} cy={CENTER} rx="11" ry="16" className="fill-brown" />
        <path d={`M${CENTER + 1} ${CENTER - 16}c-7 9 7 20 -2 32`} className="fill-none stroke-cream" strokeWidth="2.5" />
      </g>
      <path
        d={`M${CENTER + FACE - 9} ${CENTER}L413 ${CENTER - 14}V${CENTER + 14}Z`}
        className="fill-brown stroke-cream" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke"
      />
    </svg>
  )
}
