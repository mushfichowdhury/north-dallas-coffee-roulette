import { useState, type Dispatch } from 'react'
import type { Action, State } from '../app/state'
import { useLocate } from '../app/useLocate'
import { Heading } from '../components/Heading'
import { CITIES, searchRects } from '../domain/cities'
import type { CityId } from '../domain/types'

const ALL = CITIES.map((c) => c.id)
const REQUESTS_PER_RECT = 3
const ALL_COST = CITIES.flatMap(searchRects).length * REQUESTS_PER_RECT

const PROBLEMS = {
  refused: 'Location is turned off for this site. Pick a city instead.',
  not_found: "Couldn't find your location. Pick a city instead.",
}

type Props = { state: State; dispatch: Dispatch<Action> }

export function CitiesScreen({ state, dispatch }: Props) {
  const [chosen, setChosen] = useState<CityId[]>(state.place?.kind === 'cities' ? state.place.ids : [])
  const [confirming, setConfirming] = useState(false)
  const { locate, locating, problem } = useLocate((here) =>
    dispatch({ type: 'choosePlace', place: { kind: 'near', here } }))

  const search = (ids: CityId[]) => dispatch({ type: 'choosePlace', place: { kind: 'cities', ids } })
  const toggle = (id: CityId) => {
    setConfirming(false)
    setChosen(ALL.filter((c) => (c === id ? !chosen.includes(c) : chosen.includes(c))))
  }

  return (
    <main className="mx-auto w-full max-w-5xl grow px-5 pt-8 lg:px-10 lg:pt-14">
      <Heading className="text-[clamp(3.25rem,17.5vw,6.5rem)]">Where to?</Heading>
      <p className="mt-3 max-w-[34ch] text-lg">Pick one city or a few, and we'll find coffee shops rated 4.0 and up.</p>

      <fieldset className="mt-6">
        <legend className="sr-only">Cities</legend>
        <div className="flex flex-wrap gap-2">
          {CITIES.map(({ id, name }) => (
            <label key={id} className="choice font-display text-[1.7rem] font-bold">
              <input type="checkbox" className="sr-only" checked={chosen.includes(id)} onChange={() => toggle(id)} />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 -ml-3 flex flex-wrap gap-x-4">
        <button type="button" className="text-button" disabled={locating} onClick={locate}>
          {locating ? 'Finding you' : 'Near me'}
        </button>
        <button type="button" className="text-button" onClick={() => setConfirming(true)}>All {ALL.length} cities</button>
      </div>
      {problem && <p role="alert" className="mt-2 font-bold">{PROBLEMS[problem]}</p>}

      <div className="sticky bottom-0 -mx-5 mt-6 bg-cream px-5 py-4 lg:static lg:mx-0 lg:max-w-md lg:px-0">
        {confirming ? (
          <div role="group" aria-label={`Search all ${ALL.length} cities`}>
            <p className="mb-3 font-bold">This can use up to {ALL_COST} of the month's 1,000 free searches.</p>
            <button type="button" className="main-button w-full" autoFocus onClick={() => search(ALL)}>Search all {ALL.length}</button>
            <button type="button" className="text-button mt-1 w-full" onClick={() => setConfirming(false)}>Pick cities instead</button>
          </div>
        ) : (
          <button
            type="button" className="main-button w-full" disabled={chosen.length === 0}
            onClick={() => (chosen.length === ALL.length ? setConfirming(true) : search(chosen))}
          >
            Find coffee
          </button>
        )}
      </div>
    </main>
  )
}
