import { useEffect, useRef, useState } from 'react'
import type { LatLng } from '../domain/types'

const GIVE_UP_MS = 10_000

export type LocateProblem = 'refused' | 'not_found'

/** Asks the browser for a location once per `locate()` call. The answer is never stored. */
export function useLocate(onFound: (here: LatLng) => void) {
  const [locating, setLocating] = useState(false)
  const [problem, setProblem] = useState<LocateProblem | null>(null)
  const cancel = useRef(() => {})
  useEffect(() => () => cancel.current(), [])

  const locate = () => {
    if (locating) return
    let waiting = true
    const finish = (result: LocateProblem | null) => {
      waiting = false
      clearTimeout(timer)
      setLocating(false)
      setProblem(result)
    }
    // The browser's own timeout doesn't count time spent on its permission question.
    const timer = setTimeout(() => finish('not_found'), GIVE_UP_MS)
    cancel.current = () => { waiting = false; clearTimeout(timer) }
    setProblem(null)
    setLocating(true)
    if (!navigator.geolocation) return finish('not_found')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!waiting) return
        finish(null)
        onFound({ lat: coords.latitude, lng: coords.longitude })
      },
      (error) => { if (waiting) finish(error.code === 1 ? 'refused' : 'not_found') },
      { timeout: GIVE_UP_MS, maximumAge: 60_000 },
    )
  }
  return { locate, locating, problem }
}
