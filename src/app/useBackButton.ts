import { useEffect, useRef, type Dispatch } from 'react'
import type { Action, Screen, State } from './state'

/** How many Back presses each screen is from the start. Back from a result returns to the shortlist. */
const DEPTH: Partial<Record<Screen, number>> = { cities: 0, filter: 1, spin: 2, result: 2 }

type Entry = { depth?: number; openedHere?: boolean } | null

/** Makes the browser's Back button move between screens, so nothing is lost or searched for again. */
export function useBackButton(state: State, dispatch: Dispatch<Action>) {
  const at = useRef(0)
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    // After a reload the page starts over, whatever this entry used to be.
    history.replaceState({ depth: 0 }, '')

    const onPop = (e: PopStateEvent) => {
      const depth = (e.state as Entry)?.depth
      if (depth === undefined) return
      at.current = depth
      const { screen, place } = latest.current
      const current = DEPTH[screen]
      if (current === undefined || depth === current) return
      if (depth < current) return dispatch({ type: 'goTo', screen: depth === 0 ? 'cities' : 'filter' })
      if (place && current === 0) dispatch({ type: 'goTo', screen: 'filter' })
      // An old spin can't be reopened, so Forward stops at the shortlist.
      if (depth > 1) history.back()
    }
    // Following a # link makes an entry without our marker.
    const onHash = () => {
      if (!history.state) history.replaceState({ depth: at.current, openedHere: true }, '')
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  useEffect(() => {
    const depth = DEPTH[state.screen]
    if (depth === undefined || depth === at.current) return
    if (depth < at.current) history.go(depth - at.current)
    else for (let d = at.current + 1; d <= depth; d++) history.pushState({ depth: d }, '')
    at.current = depth
  }, [state.screen])
}

/** True when the page you're on was opened from inside the app, so Back returns to it. */
export const openedHere = () => (history.state as Entry)?.openedHere === true
