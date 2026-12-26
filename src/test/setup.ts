import '@testing-library/jest-dom/vitest'

export function setReducedMotion(reduced: boolean) {
  window.matchMedia = (query) => ({ matches: reduced && query.includes('reduce') }) as MediaQueryList
}
// Server tests run without a window.
if (typeof window !== 'undefined') setReducedMotion(false)
