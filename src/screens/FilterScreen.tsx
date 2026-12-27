import { useCallback, useEffect, useMemo, useRef, type Dispatch } from 'react'
import { keysFor, type Action, type SearchKey, type State } from '../app/state'
import { useNow } from '../app/useNow'
import { Choice, FilterSheet } from '../components/FilterSheet'
import { GoogleCredit } from '../components/GoogleCredit'
import { ShopRow } from '../components/ShopRow'
import { findChains } from '../domain/chains'
import { filterShops, mostRestrictive, NO_FILTERS, sortShops } from '../domain/filters'
import { listOf, shopCount } from '../domain/format'
import { cityName } from '../domain/labels'
import type { FilterKey, Filters, Sort } from '../domain/types'

type Props = { state: State; dispatch: Dispatch<Action> }

const FILTER_NAMES: Record<FilterKey, string> = {
  minRating: 'rating', minReviews: 'reviews', prices: 'price', open: 'open hours', maxMiles: 'distance', amenities: '"good to have"', noChains: '"no chains"',
}
const placeName = (key: SearchKey) => (key === 'near' ? 'the area near you' : cityName(key))

const countActive = (f: Filters) =>
  [f.minRating, f.minReviews, f.maxMiles, f.open !== 'any' || null].filter((x) => x !== null).length
  + f.prices.length + f.amenities.length + Number(f.noChains) + Number(f.confirmedOnly)

export function FilterScreen({ state, dispatch }: Props) {
  const { filters, here, shops, removed, loading, failed, place } = state
  const now = useNow()
  // Counted over every loaded shop, so removing one branch can't make the rest look local.
  const chains = useMemo(() => findChains(shops), [shops])
  const context = useMemo(() => ({ now, here, chains }), [now, here, chains])
  const heading = useRef<HTMLHeadingElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const sheet = useRef<HTMLDialogElement>(null)
  const focusRow = useRef<number | null>(null)

  const kept = useMemo(() => shops.filter((s) => !removed.includes(s.id)), [shops, removed])
  const matches = useMemo(
    () => sortShops(filterShops(kept, filters, context), state.sort, context), [kept, filters, context, state.sort])
  const order = useRef(matches)
  order.current = matches

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])
  // After a removal, focus the shop that took its place, or the heading once none are left.
  useEffect(() => {
    if (focusRow.current === null) return
    const buttons = list.current?.querySelectorAll<HTMLElement>('[data-remove]') ?? []
    const next = buttons[Math.min(focusRow.current, buttons.length - 1)] ?? heading.current
    next?.focus()
    focusRow.current = null
  }, [removed])

  const setFilters = (next: Filters) => dispatch({ type: 'setFilters', filters: next })
  const dispatchRef = useRef(dispatch)
  dispatchRef.current = dispatch
  const remove = useCallback((id: string) => {
    focusRow.current = order.current.findIndex((s) => s.id === id)
    dispatchRef.current({ type: 'remove', id })
  }, [])

  const count = matches.length
  const busy = loading.length > 0
  const allFailed = !busy && shops.length === 0 && failed.length > 0
  const nothingHere = !busy && shops.length === 0 && failed.length === 0
  const active = countActive(filters)
  const culprit = shops.length > 0 && count === 0 ? mostRestrictive(kept, filters, context) : null
  const title =
    count > 0 ? `${shopCount(count)} ${count === 1 ? 'matches' : 'match'}`
    : allFailed ? "Couldn't load shops"
    : busy && shops.length === 0 ? 'Finding coffee'
    : nothingHere ? 'No shops here'
    : 'No shops match'

  const lead = 'text-lg'
  const pickCity = (
    <button type="button" className="main-button mt-4 w-full" onClick={() => dispatch({ type: 'goTo', screen: 'cities' })}>Pick a city</button>
  )

  return (
    <main className="mx-auto w-full max-w-3xl grow px-5 pt-2 lg:pt-8">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 font-bold">{!place ? '' : place.kind === 'near' ? 'Within 5 miles of you' : listOf(keysFor(place).map(placeName))}</p>
        <button type="button" className="text-button -mr-3 shrink-0" onClick={() => dispatch({ type: 'goTo', screen: 'cities' })}>Change place</button>
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-2 text-[clamp(3rem,15vw,5.5rem)]">{title}</h1>
      <p role="status" className="sr-only">{busy ? 'Finding coffee' : title}</p>

      {state.notice === 'none_left' && <p className={`mt-3 font-bold ${lead}`}>That was the last shop on your shortlist. Pick a new one.</p>}
      {busy && <p className="mt-3">Searching {listOf(loading.map(placeName))}.</p>}
      {failed.length > 0 && !busy && (
        <div className="mt-3">
          <p className={lead}>
            {state.loadError === 'daily_limit' ? "We've used today's searches. Try again tomorrow."
              : allFailed ? 'Google Maps might be having trouble. Your filters are still here.'
              : `Couldn't load ${listOf(failed.map(placeName))}.`}
          </p>
          {state.loadError !== 'daily_limit' && (
            <button type="button" className={allFailed ? 'main-button mt-4 w-full' : 'text-button -ml-3'} onClick={() => dispatch({ type: 'retry' })}>Try again</button>
          )}
        </div>
      )}
      {nothingHere && (
        <>
          <p className={`mt-3 ${lead}`}>{place?.kind === 'near' ? 'None of our cities have a coffee shop within 5 miles of you.' : "Google doesn't list any coffee shops there."}</p>
          {pickCity}
        </>
      )}

      {shops.length > 0 && (
        <>
          <div className="mt-5 flex flex-wrap gap-2">
            <Choice type="checkbox" name="quick-open" checked={filters.open === 'now'} onPick={() => setFilters({ ...filters, open: filters.open === 'now' ? 'any' : 'now' })}>Open now</Choice>
            <Choice type="checkbox" name="quick-rating" checked={filters.minRating === 4.5} onPick={() => setFilters({ ...filters, minRating: filters.minRating === 4.5 ? null : 4.5 })}>4.5+</Choice>
            <Choice type="checkbox" name="quick-chains" checked={filters.noChains} onPick={() => setFilters({ ...filters, noChains: !filters.noChains })}>No chains</Choice>
            <button type="button" className="choice font-bold" onClick={() => sheet.current?.showModal()}>All filters{active > 0 && ` (${active})`}</button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
            <label className="flex items-center gap-2">
              Sort by
              <select className="min-h-11 rounded-lg bg-transparent font-bold underline decoration-2 underline-offset-4" value={state.sort} onChange={(e) => dispatch({ type: 'setSort', sort: e.target.value as Sort })}>
                <option value="rating">rating</option>
                <option value="reviews">most reviews</option>
                <option value="distance" disabled={!here}>distance</option>
              </select>
            </label>
            {removed.length > 0 && (
              <button type="button" className="text-button -mr-3" onClick={() => dispatch({ type: 'restoreAll' })}>Restore {shopCount(removed.length)}</button>
            )}
          </div>
          <FilterSheet ref={sheet} filters={filters} count={count} here={here} onChange={setFilters} onLocated={(at) => dispatch({ type: 'locate', here: at })} />

          {count === 0 ? (
            <div className="mt-4">
              {kept.length === 0 ? <p className={lead}>You removed every shop.</p> : culprit ? (
                <button type="button" className="main-button w-full" onClick={() => setFilters({ ...filters, [culprit]: NO_FILTERS[culprit] })}>Remove the {FILTER_NAMES[culprit]} filter</button>
              ) : (
                <button type="button" className="main-button w-full" onClick={() => setFilters(NO_FILTERS)}>Clear all filters</button>
              )}
            </div>
          ) : (
            <ul ref={list} className="mt-2">
              {matches.map((shop) => <ShopRow key={shop.id} shop={shop} context={context} wanted={filters.amenities} onRemove={remove} />)}
            </ul>
          )}
          {state.incomplete.length > 0 && <p className="mt-3 text-sm">Google limits each search, so a few shops may be missing.</p>}
          <GoogleCredit sample={state.sample} />
          {count > 0 && (
            <div className="sticky bottom-0 -mx-5 mt-4 border-t-2 border-brown bg-cream px-5 py-3">
              <button type="button" className="main-button w-full" onClick={() => dispatch({ type: 'lockIn', shops: matches })}>
                {count === 1 ? 'Go with this one' : `Lock in ${shopCount(count)}`}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  )
}
