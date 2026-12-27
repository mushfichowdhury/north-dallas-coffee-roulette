import { useEffect, useState, type Dispatch, type ReactNode } from 'react'
import { fetchPhoto } from '../app/client'
import type { Action, State } from '../app/state'
import { useNow } from '../app/useNow'
import { Price, TopRated } from '../components/Facts'
import { GoogleCredit } from '../components/GoogleCredit'
import { Heading } from '../components/Heading'
import { fitWords } from '../domain/format'
import { todaysHours } from '../domain/hours'
import type { Shop, ShopPhoto } from '../domain/types'

type Props = { state: State; dispatch: Dispatch<Action> }

/** The next result puts its buttons in the same place, so a double tap would reject a shop unseen. */
const IGNORE_TAPS_MS = 600

/** Photo links already paid for on this visit. Memory only. */
const photoUrls = new Map<string, string>()

const SHORT_NAME = 'clamp(3.5rem, 12vw, 8.5rem)'
const LONG_NAME = 'clamp(3rem, 6.5vw, 5.5rem)'

const directionsTo = (shop: Shop) =>
  `https://www.google.com/maps/dir/?${new URLSearchParams({
    api: '1', destination: `${shop.name}, ${shop.address}`, destination_place_id: shop.id,
  })}`

const Out = ({ href, children }: { href: string; children: string }) =>
  href ? <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">{children}</a> : <>{children}</>

function Photo({ photo, alt }: { photo: ShopPhoto; alt: string }) {
  const [url, setUrl] = useState(() => photoUrls.get(photo.name) ?? null)
  useEffect(() => {
    if (photoUrls.has(photo.name)) return
    let wanted = true
    // Wait a tick so React's development double-run can't pay for the photo twice.
    void Promise.resolve().then(async () => {
      if (!wanted) return
      const found = await fetchPhoto(photo.name).catch(() => null)
      if (found) photoUrls.set(photo.name, found)
      if (wanted) setUrl(found)
    })
    return () => { wanted = false }
  }, [photo.name])
  if (!url) return null
  return (
    <figure className="md:w-[40%] md:shrink-0">
      <img src={url} alt={alt} onError={() => setUrl(null)} className="aspect-[4/3] w-full rounded-lg object-cover md:aspect-[4/5]" />
      <figcaption className="mt-2 text-sm">
        Photo by <Out href={photo.authorUrl}>{photo.authorName}</Out> on <Out href={photo.sourceUrl}>Google Maps</Out>
      </figcaption>
    </figure>
  )
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-t-2 border-cream/30 py-2.5">
      <dt className="w-20 shrink-0">{term}</dt>
      <dd className="min-w-0 font-bold break-words">{children}</dd>
    </div>
  )
}

export function ResultScreen({ state, dispatch }: Props) {
  const now = useNow()
  const [openedAt] = useState(() => performance.now())
  const act = (type: 'spinAgain' | 'notThisOne') => {
    if (performance.now() - openedAt > IGNORE_TAPS_MS) dispatch({ type })
  }
  if (!state.draw) return null
  const { winner } = state.draw
  const { rating, reviewCount, price } = winner

  return (
    <main className="mx-auto w-full max-w-6xl grow px-5 pt-2 pb-8 lg:px-10">
      <button type="button" className="text-button -ml-3" onClick={() => dispatch({ type: 'goTo', screen: 'filter' })}>Edit shortlist</button>
      <div className="mt-6 flex flex-col gap-7 md:mt-[6dvh] md:flex-row md:items-start md:gap-12">
        <div className="@container min-w-0 grow">
          <p className="text-lg font-bold">You're going to</p>
          <Heading className="mt-2 break-words text-gold" fontSize={fitWords(winner.name, winner.name.length > 18 ? LONG_NAME : SHORT_NAME)}>{winner.name}</Heading>
          <p className="mt-4 empty:hidden"><TopRated shop={winner} /></p>
          <dl className="mt-7 max-w-xl">
            <Detail term="Rating">
              {rating === null ? 'Not listed' : `${rating.toFixed(1)}${reviewCount === null ? '' : ` from ${reviewCount.toLocaleString('en-US')} ${reviewCount === 1 ? 'review' : 'reviews'}`}`}
            </Detail>
            <Detail term="Price">{price === null ? 'Not listed' : <Price price={price} />}</Detail>
            <Detail term="Today">{todaysHours(winner, now) ?? 'Not listed'}</Detail>
            <Detail term="Address">{winner.address.replace(/, USA$/, '')}</Detail>
          </dl>
          <div className="mt-5 max-w-xl">
            {state.sample ? <p>This is a sample shop, so there are no directions.</p> : (
              <a href={directionsTo(winner)} target="_blank" rel="noreferrer" className="main-button flex w-full items-center justify-center">Get directions</a>
            )}
            <div className="mt-3 flex flex-wrap gap-3 *:grow *:basis-32">
              {state.locked.length > 1 && (
                <button type="button" className="second-button" onClick={() => act('spinAgain')}>Spin again</button>
              )}
              <button type="button" className="second-button" onClick={() => act('notThisOne')}>Not this one</button>
            </div>
            <GoogleCredit sample={state.sample} />
          </div>
        </div>
        {winner.photo && <Photo photo={winner.photo} alt={winner.name} />}
      </div>
    </main>
  )
}
