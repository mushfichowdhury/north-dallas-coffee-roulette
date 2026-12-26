import { useReducer } from 'react'
import { initialState, reduce } from './app/state'
import { SampleBanner } from './components/SampleBanner'
import { SpinScreen } from './screens/SpinScreen'

export function App() {
  const [state, dispatch] = useReducer(reduce, initialState)
  return (
    <>
      {state.sample && <SampleBanner />}
      {state.screen === 'spin' ? <SpinScreen state={state} dispatch={dispatch} /> : <h1>North Dallas Coffee Roulette</h1>}
    </>
  )
}
