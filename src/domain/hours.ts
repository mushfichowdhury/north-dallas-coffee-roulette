import { clockTime } from './format.js'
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

const DALLAS_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' })
const ALL_DAY_MS = 24 * 3_600_000

/** Google sends about a week of hours, so a shop that never closes looks open for days. */
export const isAlwaysOpen = (closesAt: Date, now: Date) => closesAt.getTime() - now.getTime() > ALL_DAY_MS

/** Today's hours in Dallas, or null when Google doesn't say. */
export function todaysHours(shop: Shop, now: Date): string | null {
  if (!shop.hours) return null
  const { closesAt } = openStatus(shop, now)
  if (closesAt && isAlwaysOpen(closesAt, now)) return 'Open 24 hours'
  const today = DALLAS_DAY.format(now)
  const spans = shop.hours
    .map((h) => ({ open: new Date(h.open), close: new Date(h.close) }))
    .filter((s) => DALLAS_DAY.format(s.open) === today || (s.open <= now && now < s.close))
    .sort((a, b) => a.open.getTime() - b.open.getTime())
  return spans.map((s) => `${clockTime(s.open)} to ${clockTime(s.close)}`).join(', ') || 'Closed today'
}
