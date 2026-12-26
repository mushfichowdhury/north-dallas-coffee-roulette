import { useEffect, type Dispatch } from 'react'
import type { ShopsRequest } from '../domain/types'
import { ApiFailure, fetchShops } from './client'
import type { Action, SearchKey, State } from './state'

const AT_ONCE = 3

async function load(state: State, dispatch: Dispatch<Action>, signal: AbortSignal) {
  // Wait a tick so React's development double-run can't send (and pay for) a search twice.
  await Promise.resolve()
  if (signal.aborted) return
  const { place } = state
  const queue = [...state.loading]
  const requestFor = (key: SearchKey): ShopsRequest | null =>
    key !== 'near' ? { city: key } : place?.kind === 'near' ? { near: place.here } : null

  const worker = async () => {
    for (let key = queue.shift(); key && !signal.aborted; key = queue.shift()) {
      const req = requestFor(key)
      if (!req) continue
      try {
        const res = await fetchShops(req, signal)
        if (!signal.aborted) dispatch({ type: 'loaded', key, res })
      } catch (e) {
        if (signal.aborted) return
        const error = e instanceof ApiFailure ? e.code : 'google_failed'
        if (error === 'unauthorized') {
          queue.length = 0
          return dispatch({ type: 'sessionExpired' })
        }
        dispatch({ type: 'loadFailed', key, error })
        if (error === 'daily_limit')
          for (const waiting of queue.splice(0)) dispatch({ type: 'loadFailed', key: waiting, error })
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
}

/** Fetches whatever `state.loading` lists each time `state.search` changes. */
export function useShops(state: State, dispatch: Dispatch<Action>) {
  useEffect(() => {
    if (state.loading.length === 0) return
    const controller = new AbortController()
    void load(state, dispatch, controller.signal)
    return () => controller.abort()
    // `search` marks a new list to fetch; other state changes must not restart it.
  }, [state.search])
  return { retry: () => dispatch({ type: 'retry' }) }
}
