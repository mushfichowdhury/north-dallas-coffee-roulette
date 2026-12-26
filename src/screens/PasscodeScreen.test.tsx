import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Action } from '../app/state'
import { PasscodeScreen } from './PasscodeScreen'

const dispatch = vi.fn<(a: Action) => void>()
const answer = (status: number, body: unknown) => {
  const fetcher = vi.fn(async (_url: string, _init?: RequestInit) => Response.json(body, { status }))
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
beforeEach(() => dispatch.mockClear())
afterEach(() => vi.unstubAllGlobals())

const enter = async (text: string) => {
  render(<PasscodeScreen dispatch={dispatch} />)
  await userEvent.type(screen.getByLabelText('Passcode'), text)
  await userEvent.click(screen.getByRole('button', { name: 'Enter' }))
}

test('the right passcode signs in', async () => {
  const fetcher = answer(200, { authed: true, sample: false })
  await enter('beans')
  expect(JSON.parse(fetcher.mock.calls[0][1]!.body as string)).toEqual({ passcode: 'beans' })
  expect(dispatch).toHaveBeenCalledWith({ type: 'signedIn', sample: false })
})

test('a wrong passcode explains itself and keeps what was typed', async () => {
  answer(401, { error: 'wrong_passcode' })
  await enter('decaf')
  const input = screen.getByLabelText('Passcode')
  expect(input).toHaveValue('decaf')
  expect(input).toHaveAccessibleDescription("That passcode isn't right. Check it and try again.")
  expect(input).toBeInvalid()
  expect(input).toHaveFocus()
  expect(dispatch).not.toHaveBeenCalled()
})

test('too many tries says how long to wait', async () => {
  answer(429, { error: 'too_many_tries' })
  await enter('decaf')
  expect(screen.getByRole('alert')).toHaveTextContent('Too many tries. Wait 15 minutes, then try again.')
})

test('an empty passcode is not sent', async () => {
  const fetcher = answer(200, {})
  render(<PasscodeScreen dispatch={dispatch} />)
  await userEvent.click(screen.getByRole('button', { name: 'Enter' }))
  expect(fetcher).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toHaveTextContent('Type the passcode first.')
})
