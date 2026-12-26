import { useEffect, useRef, type ReactNode } from 'react'

/** The one h1 of a screen. It takes focus when the screen opens, so screen readers start there. */
export function Heading({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1} className={className}>
      {children}
    </h1>
  )
}
