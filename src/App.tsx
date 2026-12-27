import { useRef, useState } from 'react'
import { Cup } from './Cup'
import { CITIES, SHOPS, WINNER } from './shops'
import { playTick, playWin } from './sound'
import { dealWheel, landingAngle } from './spin'
import { Wheel } from './Wheel'

const address = `${WINNER.street}, ${WINNER.city}`
const mapLink = `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${WINNER.street.replace(/ #.*/, '')}, ${WINNER.city}, TX`)}`

export function App() {
  const [shops, setShops] = useState(dealWheel)
  const [from, setFrom] = useState(0)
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
    setFrom(0)
    setTo(again ? landingAngle(0, next.indexOf(WINNER)) : null)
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
    <main className="mx-auto grid max-w-6xl gap-x-16 px-5 pt-6 pb-16 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-6 lg:self-start">
        <header className="flex items-start justify-between gap-4">
          <h1 className="title text-[clamp(1.4rem,7.2vw,2.5rem)]">Coffee<br />Roulette</h1>
          <button type="button" className="toggle" onClick={toggleSound}>
            {sound ? 'Sound on' : 'Sound off'}
          </button>
        </header>
        <div className="mx-auto mt-9 max-w-[min(34rem,62dvh)]">
          <Wheel shops={shops} from={from} to={to} onTick={() => soundOn.current && playTick()} onLanded={landed} />
        </div>
        <button type="button" className="game-button mt-7 w-full" aria-disabled={to !== null} onClick={spin}>
          {to === null ? 'Spin' : 'Spinning'}
        </button>
      </div>

      <section aria-labelledby="shops" className="mt-14 lg:mt-1">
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
        <Cup className="mx-auto w-28" />
        <p className="blink mt-5 font-pixel text-sm text-gold">You got</p>
        <h2 id="winner" className="mt-4 font-pixel text-xl leading-normal text-white">
          {WINNER.name.split(' ').map((word) => <span key={word}><span className="whitespace-nowrap">{word}</span> </span>)}
        </h2>
        <p className="mt-3">{address}</p>
        <button type="button" className="game-button mt-6 w-full" onClick={() => close('again')}>Spin again</button>
        <div className="mt-3 flex justify-between">
          <a className="plain-link" href={mapLink} target="_blank" rel="noreferrer">See map</a>
          <button type="button" className="plain-link" onClick={() => close('')}>Close</button>
        </div>
      </dialog>
    </main>
  )
}
