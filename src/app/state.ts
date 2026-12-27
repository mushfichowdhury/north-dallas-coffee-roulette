import type { Draw } from '../domain/draw'
import { NO_FILTERS } from '../domain/filters'
import type { ApiErrorCode, CityId, Filters, LatLng, Shop, ShopsResponse, Sort } from '../domain/types'

export type Screen = 'starting' | 'passcode' | 'cities' | 'filter' | 'spin' | 'result'
export type Place = { kind: 'cities'; ids: CityId[] } | { kind: 'near'; here: LatLng }
/** One request to our API: a single city, or the area around you. */
export type SearchKey = CityId | 'near'

export type State = {
  screen: Screen
  sample: boolean
  place: Place | null
  here: LatLng | null
  shops: Shop[]
  /** Changes whenever `loading` should be fetched afresh. */
  search: number
  loading: SearchKey[]
  loaded: SearchKey[]
  failed: SearchKey[]
  incomplete: SearchKey[]
  loadError: ApiErrorCode | null
  filters: Filters
  sort: Sort
  removed: string[]
  locked: Shop[]
  draw: Draw | null
  autoSpin: boolean
  notice: 'none_left' | null
}

export type Action =
  | { type: 'signedIn'; sample: boolean }
  | { type: 'sessionExpired' }
  | { type: 'choosePlace'; place: Place }
  | { type: 'loaded'; key: SearchKey; res: ShopsResponse }
  | { type: 'loadFailed'; key: SearchKey; error: ApiErrorCode }
  | { type: 'retry' }
  | { type: 'locate'; here: LatLng }
  | { type: 'setFilters'; filters: Filters }
  | { type: 'setSort'; sort: Sort }
  | { type: 'remove'; id: string }
  | { type: 'restoreAll' }
  | { type: 'lockIn'; shops: Shop[] }
  | { type: 'spin'; draw: Draw }
  | { type: 'reveal' }
  | { type: 'spinAgain' }
  | { type: 'notThisOne' }
  | { type: 'goTo'; screen: 'cities' | 'filter' }

export const initialState: State = {
  screen: 'starting', sample: false, place: null, here: null, shops: [], search: 0,
  loading: [], loaded: [], failed: [], incomplete: [], loadError: null,
  filters: { ...NO_FILTERS, minRating: 4, noChains: true }, sort: 'rating', removed: [], locked: [], draw: null, autoSpin: false, notice: null,
}

export const keysFor = (place: Place): SearchKey[] => (place.kind === 'near' ? ['near'] : place.ids)

function choosePlace(state: State, place: Place): State {
  const keys = keysFor(place)
  // A city already in memory is kept, so adding one more city costs only that city.
  const loaded = place.kind === 'cities' ? state.loaded.filter((k) => keys.includes(k)) : []
  return {
    ...state,
    screen: 'filter', place, here: place.kind === 'near' ? place.here : state.here,
    shops: state.shops.filter((s) => loaded.includes(s.city)),
    search: state.search + 1,
    loaded, loading: keys.filter((k) => !loaded.includes(k)),
    failed: [], incomplete: state.incomplete.filter((k) => loaded.includes(k)), loadError: null, notice: null,
  }
}

/** Sends a shortlist to the right screen: wheel for two or more, the result for one, filters for none. */
function shortlist(state: State, locked: Shop[], autoSpin: boolean): State {
  const next = { ...state, locked, autoSpin, draw: null, notice: null }
  if (locked.length === 0) return { ...next, screen: 'filter', notice: 'none_left' }
  if (locked.length > 1) return { ...next, screen: 'spin' }
  return { ...next, screen: 'result', draw: { winner: locked[0], wheel: locked, winnerIndex: 0 } }
}

export function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'signedIn': {
      const next = { ...state, sample: action.sample }
      return state.place ? choosePlace(next, state.place) : { ...next, screen: 'cities' }
    }
    case 'sessionExpired':
      return { ...state, screen: 'passcode' }
    case 'choosePlace':
      return choosePlace(state, action.place)
    case 'loaded': {
      const { key, res } = action
      if (!state.loading.includes(key)) return state
      const known = new Set(state.shops.map((s) => s.id))
      return {
        ...state,
        sample: res.sample,
        shops: [...state.shops, ...res.shops.filter((s) => !known.has(s.id))],
        loading: state.loading.filter((k) => k !== key),
        loaded: [...state.loaded, key],
        incomplete: res.mayBeIncomplete ? [...state.incomplete, key] : state.incomplete,
      }
    }
    case 'loadFailed':
      if (!state.loading.includes(action.key)) return state
      return {
        ...state,
        loading: state.loading.filter((k) => k !== action.key),
        failed: [...state.failed, action.key],
        // Keep the more specific message when several cities fail.
        loadError: state.loadError === 'daily_limit' ? 'daily_limit' : action.error,
      }
    case 'retry':
      return {
        ...state, search: state.search + 1, loading: [...state.loading, ...state.failed], failed: [], loadError: null,
      }
    case 'locate':
      return { ...state, here: action.here }
    case 'setFilters':
      return { ...state, filters: action.filters, notice: null }
    case 'setSort':
      return { ...state, sort: action.sort }
    case 'remove':
      return { ...state, removed: [...state.removed, action.id], notice: null }
    case 'restoreAll':
      return { ...state, removed: [] }
    case 'lockIn':
      return action.shops.length > 0 ? shortlist(state, action.shops, false) : state
    case 'spin':
      return state.draw ? state : { ...state, draw: action.draw }
    case 'reveal':
      return state.draw ? { ...state, screen: 'result' } : state
    case 'spinAgain':
      return shortlist(state, state.locked, true)
    case 'notThisOne':
      return shortlist(state, state.locked.filter((s) => s.id !== state.draw?.winner.id), true)
    case 'goTo':
      return { ...state, screen: action.screen, notice: null }
  }
}
