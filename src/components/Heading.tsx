import { useEffect, useRef, type ReactNode } from 'react'

/** The one h1 of a screen. It takes focus when the screen opens, so screen readers start there. */
export function Heading({ className = '', fontSize, children }: { className?: string; fontSize?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1} className={className} style={{ fontSize }}>
      {children}
    </h1>
  )
}
