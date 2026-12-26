import { useRef, useState, type Dispatch, type SubmitEvent } from 'react'
import { ApiFailure, signIn } from '../app/client'
import type { Action } from '../app/state'
import { Heading } from '../components/Heading'

function explain(e: unknown): string {
  const code = e instanceof ApiFailure ? e.code : null
  if (code === 'wrong_passcode') return "That passcode isn't right. Check it and try again."
  if (code === 'too_many_tries') return 'Too many tries. Wait 15 minutes, then try again.'
  return "Couldn't check the passcode. Check your connection and try again."
}

export function PasscodeScreen({ dispatch }: { dispatch: Dispatch<Action> }) {
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const showError = (message: string) => {
    setError(message)
    input.current?.focus()
  }

  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    if (checking) return
    if (!passcode.trim()) return showError('Type the passcode first.')
    setChecking(true)
    try {
      const { sample } = await signIn(passcode)
      dispatch({ type: 'signedIn', sample })
    } catch (failure) {
      showError(explain(failure))
      setChecking(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl grow px-5 pt-[12dvh] pb-10">
      <Heading className="text-[clamp(3.25rem,17.5vw,6rem)]">Coffee is behind this door</Heading>
      <form onSubmit={submit} noValidate className="mt-8">
        <label htmlFor="passcode" className="font-bold">Passcode</label>
        <input
          ref={input} id="passcode" type="password" autoComplete="current-password"
          value={passcode} onChange={(e) => setPasscode(e.target.value)}
          aria-invalid={error !== null} aria-describedby={error ? 'passcode-error' : undefined}
          className="mt-1 block h-15 w-full rounded-lg border-2 border-brown bg-white px-4 text-xl"
        />
        {error && <p id="passcode-error" role="alert" className="mt-2 font-bold">{error}</p>}
        <button type="submit" className="main-button mt-5 w-full" aria-disabled={checking}>Enter</button>
      </form>
    </main>
  )
}
