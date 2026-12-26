import { useCallback, useEffect, useReducer, useState } from 'react'
import { ApiFailure, getSession } from './app/client'
import { initialState, reduce } from './app/state'
import { useBackButton } from './app/useBackButton'
import { useShops } from './app/useShops'
import { Heading } from './components/Heading'
import { SampleBanner } from './components/SampleBanner'
import type { ApiErrorCode } from './domain/types'
import { CitiesScreen } from './screens/CitiesScreen'
import { FilterScreen } from './screens/FilterScreen'
import { PasscodeScreen } from './screens/PasscodeScreen'
import { PrivacyScreen } from './screens/PrivacyScreen'
import { ResultScreen } from './screens/ResultScreen'
import { SpinScreen } from './screens/SpinScreen'

function useHash() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const update = () => setHash(location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return hash
}

function StartProblem({ code, retry }: { code: ApiErrorCode; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-xl grow px-5 pt-[12dvh]">
      <Heading className="text-[clamp(3.25rem,17.5vw,6rem)]">Not open yet</Heading>
      {code === 'not_configured' ? (
        <p className="mt-4 text-lg">The site's passcode isn't set up. Whoever runs it needs to add APP_PASSCODE and SESSION_SECRET.</p>
      ) : (
        <>
          <p className="mt-4 text-lg">Couldn't reach the site. Check your connection.</p>
          <button type="button" className="main-button mt-5 w-full" onClick={retry}>Try again</button>
        </>
      )}
    </main>
  )
}

export function App() {
  const [state, dispatch] = useReducer(reduce, initialState)
  const [problem, setProblem] = useState<ApiErrorCode | null>(null)
  const privacy = useHash() === '#privacy'
  useShops(state, dispatch)
  useBackButton(state, dispatch)

  const start = useCallback(async () => {
    setProblem(null)
    try {
      const { authed, sample } = await getSession()
      dispatch(authed ? { type: 'signedIn', sample } : { type: 'sessionExpired' })
    } catch (e) {
      setProblem(e instanceof ApiFailure ? e.code : 'google_failed')
    }
  }, [])
  useEffect(() => void start(), [start])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [state.screen, privacy])

  const screen = () => {
    if (privacy) return <PrivacyScreen />
    if (problem) return <StartProblem code={problem} retry={start} />
    switch (state.screen) {
      case 'passcode': return <PasscodeScreen dispatch={dispatch} />
      case 'cities': return <CitiesScreen state={state} dispatch={dispatch} />
      case 'filter': return <FilterScreen state={state} dispatch={dispatch} />
      case 'spin': return <SpinScreen state={state} dispatch={dispatch} />
      case 'result': return <ResultScreen key={state.draw?.winner.id} state={state} dispatch={dispatch} />
      default: return <main className="grow" />
    }
  }

  const onBrown = state.screen === 'result' && !privacy && !problem
  return (
    <div className={`flex min-h-dvh flex-col ${onBrown ? 'on-brown' : ''}`}>
      {state.sample && <SampleBanner />}
      {screen()}
      {!privacy && (
        <footer className="px-5 py-3 text-sm lg:px-10">
          <a href="#privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">Privacy and terms</a>
        </footer>
      )}
    </div>
  )
}
