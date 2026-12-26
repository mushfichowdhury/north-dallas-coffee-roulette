import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export type Env = { GOOGLE_PLACES_KEY?: string; APP_PASSCODE?: string; SESSION_SECRET?: string }

const COOKIE = 'coffee_session'
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60
const TRY_WINDOW_MS = 15 * 60_000
const MAX_WRONG_TRIES = 5

const digest = (value: string) => createHash('sha256').update(value).digest()
const sameText = (a: string, b: string) => timingSafeEqual(digest(a), digest(b))
const sign = (expiry: string, secret: string) => createHmac('sha256', secret).update(expiry).digest('base64url')

export type Access = 'open' | 'passcode' | 'not_configured'

/** Sample data may be open; live Google data never is. */
export function accessMode(env: Env): Access {
  if (env.APP_PASSCODE && env.SESSION_SECRET) return 'passcode'
  return env.GOOGLE_PLACES_KEY || env.APP_PASSCODE ? 'not_configured' : 'open'
}

export function createSession(secret: string, now: Date): string {
  const expiry = String(now.getTime() + MAX_AGE_SECONDS * 1000)
  return `${COOKIE}=${expiry}.${sign(expiry, secret)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}`
}

export function hasSession(req: Request, env: Env, now: Date): boolean {
  const mode = accessMode(env)
  if (mode !== 'passcode') return mode === 'open'
  const cookie = (req.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))
  const [expiry, signature] = cookie?.slice(COOKIE.length + 1).split('.') ?? []
  if (!expiry || !signature || !sameText(signature, sign(expiry, env.SESSION_SECRET!))) return false
  return Number(expiry) > now.getTime()
}

export const passcodeMatches = (given: string, env: Env) => sameText(given.trim(), env.APP_PASSCODE!.trim())

// Per server instance only: it slows guessing, but a long passcode is the real protection.
const wrongTries = new Map<string, number[]>()

const recentTries = (address: string, now: Date) =>
  (wrongTries.get(address) ?? []).filter((t) => now.getTime() - t < TRY_WINDOW_MS)

export const isBlocked = (address: string, now: Date) => recentTries(address, now).length >= MAX_WRONG_TRIES

export function recordWrongTry(address: string, now: Date) {
  if (wrongTries.size > 1000) wrongTries.clear()
  wrongTries.set(address, [...recentTries(address, now), now.getTime()])
}

export const resetTries = () => wrongTries.clear()
