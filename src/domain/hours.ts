import type { Shop } from './types.js'

export type OpenStatus = { open: boolean | null; closesAt: Date | null }

export function openStatus(shop: Shop, now: Date): OpenStatus {
  if (!shop.hours) return { open: null, closesAt: null }
  const t = now.getTime()
  const spans = shop.hours
    .map((h) => ({ open: Date.parse(h.open), close: Date.parse(h.close) }))
    .sort((a, b) => a.open - b.open)
  const current = spans.findIndex((s) => s.open <= t && t < s.close)
  if (current === -1) return { open: false, closesAt: null }
  let close = spans[current].close
  for (const next of spans.slice(current + 1)) {
    if (next.open > close) break
    close = Math.max(close, next.close)
  }
  return { open: true, closesAt: new Date(close) }
}

export function opensForAnother(shop: Shop, now: Date, minutes: number): boolean | null {
  const { open, closesAt } = openStatus(shop, now)
  if (open === null) return null
  return closesAt !== null && closesAt.getTime() - now.getTime() >= minutes * 60_000
}
