import { useEffect, useRef, useState, type Dispatch } from 'react'
import type { Action, State } from '../app/state'
import { Wheel } from '../components/Wheel'
import { WheelKey } from '../components/WheelKey'
import { dealWheel, drawShop, secureRandomInt, type RandomInt } from '../domain/draw'

/** Long enough to see who won before the result takes over. */
const LINGER_MS = 1400
const AUTO_SPIN_DELAY_MS = 500

type Props = { state: State; dispatch: Dispatch<Action>; random?: RandomInt }

export function SpinScreen({ state, dispatch, random = secureRandomInt }: Props) {
  const { locked, draw, autoSpin } = state
  const [wheel] = useState(() => dealWheel(locked, random))
  const [landed, setLanded] = useState(false)
  // Set at once, before React re-renders, so a double tap can't draw twice.
  const spinning = useRef(false)

  const spin = () => {
    if (spinning.current || draw) return
    spinning.current = true
    dispatch({ type: 'spin', draw: drawShop(wheel, random) })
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
  const summary =
    wheel.length === total ? `All ${total} are on the wheel` : `${wheel.length} of ${total} on this wheel, dealt at random`

  return (
    <main className="mx-auto grid max-w-6xl gap-x-14 px-5 pt-2 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:grid-rows-[auto_auto_1fr] lg:px-10 lg:pt-6">
      <div>
        <div className="-mx-3 flex justify-between">
          <button type="button" className="text-button" onClick={() => dispatch({ type: 'goTo', screen: 'filter' })}>
            Edit shortlist
          </button>
          {draw && !landed && (
            <button type="button" className="text-button" onClick={() => dispatch({ type: 'reveal' })}>
              Skip
            </button>
          )}
        </div>
        <h1 className="mt-2 flex min-h-[2em] items-end text-[clamp(2.25rem,10.5vw,3.75rem)] break-words lg:mt-8">
          <span className="min-w-0">{landed && draw ? draw.winner.name : `${total} shops, equal odds`}</span>
        </h1>
      </div>

      <div className="mt-5 -mr-3 w-[calc(100%+0.75rem)] max-w-[min(34rem,64dvh)] justify-self-center lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-2 lg:max-w-[min(34rem,calc(100dvh-6rem))]">
        <Wheel shops={wheel} draw={draw} onLanded={() => setLanded(true)} />
      </div>

      <button type="button" className="main-button mt-5 w-full lg:mt-8" aria-disabled={draw !== null} onClick={spin}>
        {!draw ? 'Spin' : landed ? 'Picked' : 'Spinning'}
      </button>

      <section className="mt-8" aria-label="Shops on the wheel">
        <p className="mb-2 font-medium">{summary}</p>
        <WheelKey shops={wheel} winnerId={landed ? draw?.winner.id : undefined} />
      </section>

      <p role="status" className="sr-only">{landed && draw ? `${draw.winner.name} wins` : ''}</p>
    </main>
  )
}
