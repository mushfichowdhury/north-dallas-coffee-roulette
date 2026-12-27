import '@testing-library/jest-dom/vitest'

export function setReducedMotion(reduced: boolean) {
  window.matchMedia = (query) => ({ matches: reduced && query.includes('reduce') }) as MediaQueryList
}
setReducedMotion(false)
// jsdom can't draw, and opening a dialog only needs to flip its state.
HTMLCanvasElement.prototype.getContext = () => null
HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
HTMLDialogElement.prototype.close ??= function () { this.open = false; this.dispatchEvent(new Event('close')) }
