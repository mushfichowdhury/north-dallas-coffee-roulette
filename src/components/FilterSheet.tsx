import type { ReactNode, RefObject } from 'react'
import { useLocate } from '../app/useLocate'
import { AMENITIES } from '../domain/amenities'
import { NO_FILTERS } from '../domain/filters'
import { shopCount } from '../domain/format'
import { TOP_RATING } from '../domain/rating'
import type { Filters, LatLng, Price } from '../domain/types'

type Props = {
  ref: RefObject<HTMLDialogElement | null>
  filters: Filters
  count: number
  here: LatLng | null
  onChange: (filters: Filters) => void
  onLocated: (here: LatLng) => void
}

const RATINGS = [[null, 'All (4.0+)'], [4.3, '4.3+'], [4.5, '4.5+'], [TOP_RATING, 'Top rated (4.7+)']] as const
const REVIEWS = [null, 50, 200, 500] as const
const PRICES: Price[] = [1, 2, 3, 4]
const OPEN = [['any', 'Any time'], ['now', 'Open now'], ['hour', 'Open for another hour']] as const
const MILES = [null, 1, 3, 5, 10] as const

function Group({ title, disabled, children }: { title: string; disabled?: boolean; children: ReactNode }) {
  return (
    <fieldset className="mt-5" disabled={disabled}>
      <legend className="mb-1.5 font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

type ChoiceProps = { type?: 'radio' | 'checkbox'; name: string; checked: boolean; onPick: () => void; children: string }

export function Choice({ type = 'radio', name, checked, onPick, children }: ChoiceProps) {
  return (
    <label className="choice font-bold">
      <input type={type} name={name} className="sr-only" checked={checked} onChange={onPick} />
      {children}
    </label>
  )
}

const toggled = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

export function FilterSheet({ ref, filters, count, here, onChange, onLocated }: Props) {
  const { locate, locating, problem } = useLocate(onLocated)
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change })
  const close = () => ref.current?.close()
  return (
    <dialog ref={ref} aria-labelledby="filters-title" className="sheet" onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="px-5 pt-5 sm:px-7">
        <div className="flex items-center justify-between">
          <h2 id="filters-title" className="text-[2.6rem]">Filters</h2>
          <button type="button" className="text-button -mr-3" onClick={() => onChange(NO_FILTERS)}>Clear all</button>
        </div>
        <Group title="Open">
          {OPEN.map(([value, label]) => (
            <Choice key={value} name="open" checked={filters.open === value} onPick={() => set({ open: value })}>{label}</Choice>
          ))}
        </Group>
        <Group title="Chains">
          <Choice name="chains" checked={!filters.noChains} onPick={() => set({ noChains: false })}>Show all</Choice>
          <Choice name="chains" checked={filters.noChains} onPick={() => set({ noChains: true })}>No chains</Choice>
        </Group>
        <Group title="Rating">
          {RATINGS.map(([value, label]) => (
            <Choice key={label} name="rating" checked={filters.minRating === value} onPick={() => set({ minRating: value })}>{label}</Choice>
          ))}
        </Group>
        <Group title="Reviews">
          {REVIEWS.map((r) => (
            <Choice key={r} name="reviews" checked={filters.minReviews === r} onPick={() => set({ minReviews: r })}>{r === null ? 'Any' : `${r}+`}</Choice>
          ))}
        </Group>
        <Group title="Price">
          {PRICES.map((p) => (
            <Choice key={p} type="checkbox" name="price" checked={filters.prices.includes(p)} onPick={() => set({ prices: toggled(filters.prices, p) })}>{'$'.repeat(p)}</Choice>
          ))}
        </Group>
        <Group title="Distance" disabled={!here}>
          {MILES.map((m) => (
            <Choice key={m} name="miles" checked={filters.maxMiles === m} onPick={() => set({ maxMiles: m })}>{m === null ? 'Any' : `${m} ${m === 1 ? 'mile' : 'miles'}`}</Choice>
          ))}
        </Group>
        {!here && (
          <button type="button" className="text-button -ml-3" disabled={locating} onClick={locate}>{locating ? 'Finding you' : 'Share location'}</button>
        )}
        {problem && <p role="alert" className="font-bold">{problem === 'refused' ? 'Location is turned off for this site.' : "Couldn't find your location."}</p>}
        <Group title="Good to have">
          {AMENITIES.map(([key, label]) => (
            <Choice key={key} type="checkbox" name="amenity" checked={filters.amenities.includes(key)} onPick={() => set({ amenities: toggled(filters.amenities, key) })}>{label}</Choice>
          ))}
        </Group>
        <label className="mt-6 mb-5 flex min-h-11 items-start gap-3">
          <input type="checkbox" className="mt-1 size-5 shrink-0 accent-brown" checked={filters.confirmedOnly} onChange={(e) => set({ confirmedOnly: e.target.checked })} />
          <span><strong>Confirmed only</strong> <span className="block text-sm">Hide shops when Google doesn't have a detail you picked. Otherwise they stay, marked "?".</span></span>
        </label>
      </div>
      <div className="sticky bottom-0 border-t-2 border-brown bg-cream px-5 py-3 sm:px-7">
        <button type="button" className="main-button w-full" onClick={close}>{count === 0 ? 'No matches yet' : `Show ${shopCount(count)}`}</button>
      </div>
    </dialog>
  )
}
