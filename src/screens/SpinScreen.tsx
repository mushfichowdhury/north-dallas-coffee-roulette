import { useEffect, useRef, useState, type Dispatch } from 'react'
import type { Action, State } from '../app/state'
import { Wheel } from '../components/Wheel'
import { WheelKey } from '../components/WheelKey'
import { drawShop, MAX_SLICES, secureRandomInt, type RandomInt } from '../domain/draw'

/** Long enough to see where the spoon stopped before the result takes over. */
const LINGER_MS = 1400
const AUTO_SPIN_DELAY_MS = 500

type Props = { state: State; dispatch: Dispatch<Action>; random?: RandomInt }

export function SpinScreen({ state, dispatch, random = secureRandomInt }: Props) {
  const { locked, draw, autoSpin } = state
  const [landed, setLanded] = useState(false)
  // Set at once, before React re-renders, so a double tap can't draw twice.
  const spinning = useRef(false)

  const spin = () => {
    if (spinning.current || draw) return
    spinning.current = true
    dispatch({ type: 'spin', draw: drawShop(locked, random) })
  }

  useEffect(() => {
    if (!autoSpin) return
    const timer = setTimeout(spin, AUTO_SPIN_DELAY_MS)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!landed) return
    const timer = setTimeout(() => dispatch({ type: 'reveal' }), LINGER_MS)
    return () => clearTimeout(timer)
  }, [landed])

  const total = locked.length
  const slices = Math.min(total, MAX_SLICES)
  const summary =
    total <= MAX_SLICES ? `All ${total} are on the wheel`
    : draw ? `${slices} of ${total} on this wheel`
    : `${slices} of the ${total} go on the wheel, picked at random.`

  return (
    <main className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(22rem,0.8fr)]">
      <div className="flex flex-col items-center px-4 pt-2">
        <div className="flex w-full justify-between">
          <button type="button" className="text-button" onClick={() => dispatch({ type: 'goTo', screen: 'filter' })}>
            Edit shortlist
          </button>
          {draw && !landed && (
            <button type="button" className="text-button" onClick={() => dispatch({ type: 'reveal' })}>
              Skip
            </button>
          )}
        </div>
        <h1 className="mt-1 text-center text-[clamp(1.9rem,8vw,3.25rem)]">
          <span className="block">{total} shops in. </span>
          <span className="block">Equal odds.</span>
        </h1>

        <div className="relative z-10 mt-3 w-full max-w-[min(21.5rem,58dvh)] lg:max-w-[min(30rem,calc(100dvh-20rem))]">
          <Wheel count={slices} draw={draw} onLanded={() => setLanded(true)} />
        </div>

        {/* The sign post, planted in the ground below, with the button hung on it. */}
        <div className="relative -mt-4 flex w-screen flex-1 flex-col items-center pt-8 pb-6 lg:w-full">
          <div aria-hidden="true" className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-brown" />
          <button type="button" className="plank relative min-w-52" aria-disabled={draw !== null} onClick={spin}>
            {!draw ? 'Spin' : landed ? `Number ${draw.winnerIndex + 1}` : 'Spinning'}
          </button>
        </div>
      </div>

      <section className="border-t-[6px] border-brown bg-sage px-4 pt-5 pb-10 lg:border-t-0 lg:border-l-[6px] lg:px-8 lg:pt-14" aria-label="Shops on the wheel">
        <p className="mb-3 px-2 text-lg font-bold">{summary}</p>
        <WheelKey shops={draw?.wheel ?? locked} numbered={draw !== null || total <= MAX_SLICES} winnerId={landed ? draw?.winner.id : undefined} />
      </section>

      <p role="status" className="sr-only">{landed && draw ? `${draw.winner.name} wins` : ''}</p>
    </main>
  )
}
