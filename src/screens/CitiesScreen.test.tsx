import { act, fireEvent, render, screen } from '@testing-library/react'
import { initialState, type Action, type State } from '../app/state'
import { CitiesScreen } from './CitiesScreen'

const dispatch = vi.fn<(a: Action) => void>()
const locate = vi.fn<Geolocation['getCurrentPosition']>()
const show = (state: Partial<State> = {}) => render(<CitiesScreen state={{ ...initialState, ...state }} dispatch={dispatch} />)
const button = (name: string | RegExp) => screen.getByRole('button', { name })

beforeEach(() => {
  dispatch.mockClear()
  locate.mockReset()
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { geolocation: { getCurrentPosition: locate } }))
})
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

test('finds coffee in the chosen cities', () => {
  show()
  expect(screen.getAllByRole('checkbox')).toHaveLength(13)
  expect(button('Find coffee')).toBeDisabled()
  fireEvent.click(screen.getByLabelText('Plano'))
  fireEvent.click(screen.getByLabelText('Frisco'))
  fireEvent.click(button('Find coffee'))
  expect(dispatch).toHaveBeenCalledWith({ type: 'choosePlace', place: { kind: 'cities', ids: ['frisco', 'plano'] } })
})

test('remembers the current cities', () => {
  show({ place: { kind: 'cities', ids: ['allen'] } })
  expect(screen.getByLabelText('Allen')).toBeChecked()
})

test('all cities asks first because it uses up free searches', () => {
  show()
  fireEvent.click(button('All 13 cities'))
  expect(dispatch).not.toHaveBeenCalled()
  expect(screen.getByText("This can use up to 87 of the month's 1,000 free searches.")).toBeInTheDocument()
  fireEvent.click(button('Search all 13'))
  expect(dispatch.mock.calls[0][0]).toMatchObject({ type: 'choosePlace', place: { ids: { length: 13 } } })
})

test('ticking every city by hand asks first too', () => {
  show()
  for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box)
  fireEvent.click(button('Find coffee'))
  expect(dispatch).not.toHaveBeenCalled()
  expect(button('Search all 13')).toBeInTheDocument()
})

test('near me searches around you', () => {
  show()
  fireEvent.click(button('Near me'))
  act(() => locate.mock.calls[0][0]({ coords: { latitude: 33, longitude: -96.7 } } as GeolocationPosition))
  expect(dispatch).toHaveBeenCalledWith({ type: 'choosePlace', place: { kind: 'near', here: { lat: 33, lng: -96.7 } } })
})

test('refusing location leaves the cities usable', () => {
  show()
  fireEvent.click(button('Near me'))
  act(() => locate.mock.calls[0][1]!({ code: 1 } as GeolocationPositionError))
  expect(screen.getByRole('alert')).toHaveTextContent('Location is turned off for this site. Pick a city instead.')
  fireEvent.click(screen.getByLabelText('Plano'))
  expect(button('Find coffee')).toBeEnabled()
})

test('gives up on location after ten seconds and ignores a late answer', () => {
  vi.useFakeTimers()
  show()
  fireEvent.click(button('Near me'))
  expect(button('Finding you')).toBeDisabled()
  act(() => void vi.advanceTimersByTime(10_000))
  expect(screen.getByRole('alert')).toHaveTextContent("Couldn't find your location. Pick a city instead.")
  act(() => locate.mock.calls[0][0]({ coords: { latitude: 33, longitude: -96.7 } } as GeolocationPosition))
  expect(dispatch).not.toHaveBeenCalled()
})
