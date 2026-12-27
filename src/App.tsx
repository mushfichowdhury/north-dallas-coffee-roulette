import { useRef, useState } from 'react'
import { Cup } from './Cup'
import { ANSWERS, CITIES, SHOPS, WINNER } from './shops'
import { playTick, playWin } from './sound'
import { dealWheel, landingAngle, REST_ANGLE } from './spin'
import { Wheel } from './Wheel'

export function App() {
  const [shops, setShops] = useState(dealWheel)
  const [from, setFrom] = useState(REST_ANGLE)
  const [to, setTo] = useState<number | null>(null)
  const [spins, setSpins] = useState(0)
  const [sound, setSound] = useState(true)
  const soundOn = useRef(true)
  const dialog = useRef<HTMLDialogElement>(null)

  const spin = () => {
    if (to === null) setTo(landingAngle(from, shops.indexOf(WINNER)))
  }

  const landed = () => {
    setSpins((n) => n + 1)
    if (soundOn.current) playWin()
    dialog.current!.showModal()
  }

  /** Runs however the winner window closes, including the Escape key. */
  const reset = () => {
    const again = dialog.current!.returnValue === 'again'
    dialog.current!.returnValue = ''
    const next = dealWheel()
    setShops(next)
    setFrom(REST_ANGLE)
    setTo(again ? landingAngle(REST_ANGLE, next.indexOf(WINNER)) : null)
  }

  const close = (value: string) => {
    dialog.current!.returnValue = value
    dialog.current!.close()
  }

  const toggleSound = () => {
    soundOn.current = !sound
    setSound(!sound)
  }

  return (
    <main className="px-5 pt-4 pb-16 side:grid side:grid-cols-[auto_minmax(0,1fr)] side:grid-rows-[repeat(4,auto)_1fr] side:gap-x-24 side:pt-0 side:pr-10">
      <div className="hud side:col-start-2 side:pt-6">
        <p>Spins {String(spins).padStart(2, '0')}</p>
        <button type="button" className="min-h-11" onClick={toggleSound}>{sound ? 'Sound on' : 'Sound off'}</button>
      </div>
      <header className="@container mt-3 side:col-start-2 side:mt-6">
        {/* Three lines above the wheel on phones, five beside it on wide screens. */}
        <h1 className="title">
          Where <br className="hidden side:inline" />should <br className="side:hidden" />I{' '}
          <br className="hidden side:inline" />get coffee <br />from <br className="hidden side:inline" />today?
        </h1>
      </header>
      <div className="mt-5 -ml-5 side:sticky side:top-0 side:col-start-1 side:row-span-5 side:row-start-1 side:mt-0 side:flex side:h-dvh side:items-center">
        <Wheel shops={shops} from={from} to={to} onTick={() => soundOn.current && playTick()} onLanded={landed} />
      </div>
      <button type="button" className="game-button mt-5 w-full side:col-start-2 side:mt-8" aria-disabled={to !== null} onClick={spin}>
        {to === null ? 'Spin' : 'Spinning'}
      </button>

      <details className="group mt-5 side:col-start-2">
        <summary className="drop-down">
          All {SHOPS.length} shops
          <svg viewBox="0 0 7 4" shapeRendering="crispEdges" className="w-7 fill-mint group-open:rotate-180" aria-hidden="true">
            <path d="M0 0h7v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z" />
          </svg>
        </summary>
        <div className="border-4 border-t-0 border-grape px-4 pb-5">
          {CITIES.map((city) => (
            <section key={city} className="pt-6">
              <h2 className="font-pixel text-base text-gold uppercase">{city}</h2>
              <ul className="mt-2">
                {SHOPS.filter((s) => s.city === city).map((s) => (
                  <li key={s.name} className="flex flex-wrap items-baseline justify-between gap-x-4 py-1">
                    <span>{s.name}</span>
                    <span className="text-xl text-lilac">{s.street}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="mt-6 text-xl text-lilac">From local coffee guides, checked December 2026. Look up hours before you go.</p>
        </div>
      </details>

      <dialog ref={dialog} aria-labelledby="winner" className="window" onClose={reset}>
        <Cup className="mx-auto w-28 [@media(height<30rem)]:hidden" />
        <p className="blink mt-5 [@media(height<30rem)]:mt-0 font-pixel text-base text-gold uppercase">Today's answer</p>
        <h2 id="winner" className="mt-4 font-pixel text-xl leading-normal text-balance text-white uppercase">
          {ANSWERS[Math.min(Math.max(spins, 1), ANSWERS.length) - 1]}
        </h2>
        <button type="button" className="game-button mt-6 w-full" onClick={() => close('again')}>Spin again</button>
        <button type="button" className="plain-link mt-3 justify-center" onClick={() => close('')}>Close</button>
      </dialog>
    </main>
  )
}
