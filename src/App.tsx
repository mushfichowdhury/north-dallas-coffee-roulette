import { useRef, useState } from 'react'
import { Cup } from './Cup'
import { CITIES, SHOPS, WINNER } from './shops'
import { playTick, playWin } from './sound'
import { dealWheel, landingAngle, REST_ANGLE } from './spin'
import { Wheel } from './Wheel'

export function App() {
  const [shops, setShops] = useState(dealWheel)
  const [from, setFrom] = useState(REST_ANGLE)
  const [to, setTo] = useState<number | null>(null)
  const [sound, setSound] = useState(true)
  const soundOn = useRef(true)
  const dialog = useRef<HTMLDialogElement>(null)

  const spin = () => {
    if (to === null) setTo(landingAngle(from, shops.indexOf(WINNER)))
  }

  const landed = () => {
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
    <main className="px-5 pt-6 pb-16 side:grid side:grid-cols-[auto_minmax(0,1fr)] side:grid-rows-[auto_auto_1fr] side:gap-x-28 side:pt-0 side:pr-10">
      <header className="flex items-start justify-between gap-4 side:col-start-2 side:pt-12">
        <h1 className="title text-[clamp(0.85rem,4.4vw,1.9rem)]">Where should<br /> I get coffee<br /> from today?</h1>
        <button type="button" className="toggle" onClick={toggleSound}>
          {sound ? 'Sound on' : 'Sound off'}
        </button>
      </header>
      <div className="mt-6 -ml-5 side:sticky side:top-0 side:col-start-1 side:row-span-3 side:row-start-1 side:mt-0 side:flex side:h-dvh side:items-center">
        <Wheel shops={shops} from={from} to={to} onTick={() => soundOn.current && playTick()} onLanded={landed} />
      </div>
      <button type="button" className="game-button mt-6 w-full side:col-start-2 side:mt-10" aria-disabled={to !== null} onClick={spin}>
        {to === null ? 'Spin' : 'Spinning'}
      </button>

      <section aria-labelledby="shops" className="mt-14 side:col-start-2">
        <h2 id="shops" className="font-pixel text-base leading-relaxed text-gold">{SHOPS.length} local shops</h2>
        {CITIES.map((city) => (
          <div key={city} className="mt-7">
            <h3 className="font-pixel text-xs text-mint">{city}</h3>
            <ul className="mt-2">
              {SHOPS.filter((s) => s.city === city).map((s) => (
                <li key={s.name} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-dotted border-grape py-1.5">
                  <span>{s.name}</span>
                  <span className="text-lg text-lilac">{s.street}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="mt-8 text-lg text-lilac">From local coffee guides, checked December 2026. Look up hours before you go.</p>
      </section>

      <dialog ref={dialog} aria-labelledby="winner" className="window" onClose={reset}>
        <Cup className="mx-auto w-28 [@media(height<30rem)]:hidden" />
        <p className="blink mt-5 font-pixel text-sm text-gold">Today's answer</p>
        <h2 id="winner" className="mt-4 font-pixel text-xl leading-normal text-balance text-white">
          {WINNER.name}
        </h2>
        <button type="button" className="game-button mt-6 w-full" onClick={() => close('again')}>Spin again</button>
        <button type="button" className="plain-link mt-3 justify-center" onClick={() => close('')}>Close</button>
      </dialog>
    </main>
  )
}
