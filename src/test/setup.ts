import '@testing-library/jest-dom/vitest'

export function setReducedMotion(reduced: boolean) {
  window.matchMedia = (query) => ({ matches: reduced && query.includes('reduce') }) as MediaQueryList
}
// Server tests run without a window.
if (typeof window !== 'undefined') setReducedMotion(false)
if (typeof window !== 'undefined') {
  // Newer Chrome returns a promise here, which must not leak out of an effect.
  window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo
  // jsdom has no layout, so opening a dialog only needs to flip its state.
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
  HTMLDialogElement.prototype.close ??= function () { this.open = false; this.dispatchEvent(new Event('close')) }
}
