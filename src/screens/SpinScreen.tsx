import { useEffect, useRef, useState, type Dispatch } from 'react'
import type { Action, State } from '../app/state'
import { GoogleCredit } from '../components/GoogleCredit'
import { Heading } from '../components/Heading'
import { Wheel } from '../components/Wheel'
import { WheelKey } from '../components/WheelKey'
import { fitWords } from '../domain/format'
import { dealWheel, drawShop, secureRandomInt, type RandomInt } from '../domain/draw'

/** Long enough to see who won before the result takes over. */
const LINGER_MS = 1400
const AUTO_SPIN_DELAY_MS = 500

type Props = { state: State; dispatch: Dispatch<Action>; random?: RandomInt }

export function SpinScreen({ state, dispatch, random = secureRandomInt }: Props) {
  const { locked, draw, autoSpin } = state
  const [wheel] = useState(() => draw?.wheel ?? dealWheel(locked, random))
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
  const title = landed && draw ? draw.winner.name : `${total} shops, equal odds`
  const summary =
    wheel.length === total ? `All ${total} are on the wheel` : `${wheel.length} of ${total} on this wheel, dealt at random`

  return (
    <main className="md:grid md:grid-cols-[58%_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
      <div className="@container mx-5 pt-2 md:col-start-2 md:mr-8 md:ml-0 md:pt-6 lg:mr-12">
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
        <Heading className="mt-2 flex min-h-[1.76em] items-end text-[clamp(3.25rem,17.5vw,4.25rem)] break-words md:mt-[4dvh] md:text-[clamp(2.75rem,min(8.6vw,17dvh),6.5rem)]">
          <span className="min-w-0" style={{ fontSize: fitWords(title, '1em') }}>{title}</span>
        </Heading>
      </div>

      {/* The dial runs off the left edge; the pointer marks where its names read level. */}
      <div className="relative mt-4 h-[clamp(17rem,47dvh,27rem)] overflow-hidden md:sticky md:top-0 md:col-start-1 md:row-span-2 md:row-start-1 md:mt-0 md:h-dvh">
        <div className="absolute top-1/2 right-12 w-[172vw] -translate-y-1/2 md:right-[13%] md:w-[86vw]">
          <Wheel shops={wheel} draw={draw} onLanded={() => setLanded(true)} />
        </div>
        <i aria-hidden="true" className="absolute top-1/2 right-3 h-9 w-8 -translate-y-1/2 bg-brown [clip-path:polygon(0_50%,100%_0,100%_100%)] md:right-[7%]" />
      </div>

      <div className="px-5 pb-12 md:col-start-2 md:px-0 md:pr-8 lg:pr-12">
        <button type="button" className="main-button mt-5 w-full" aria-disabled={draw !== null} onClick={spin}>
          {!draw ? 'Spin' : landed ? 'Picked' : 'Spinning'}
        </button>
        <section className="mt-6" aria-label="Shops on the wheel">
          <p className="mb-2 font-bold">{summary}</p>
          <WheelKey shops={wheel} winnerId={landed ? draw?.winner.id : undefined} />
          <GoogleCredit sample={state.sample} />
        </section>
      </div>

      <p role="status" className="sr-only">{landed && draw ? `${draw.winner.name} wins` : ''}</p>
    </main>
  )
}
