import { CITIES, overlaps, rectAround, searchRects, splitRect, type Rect } from '../src/domain/cities.js'
import { milesBetween } from '../src/domain/filters.js'
import { isListed } from '../src/domain/rating.js'
import type { ApiErrorCode, LatLng, SessionInfo, Shop, ShopsResponse } from '../src/domain/types.js'
import { sampleShops } from './sample.js'
import { GoogleError, photoUrl, searchGoogle, toShop } from './google.js'
import { accessMode, createSession, hasSession, isBlocked, passcodeMatches, recordWrongTry, type Env } from './session.js'

const STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401, wrong_passcode: 401, too_many_tries: 429, bad_request: 400,
  daily_limit: 429, google_failed: 502, not_configured: 500,
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
const fail = (error: ApiErrorCode) => json({ error }, STATUS[error])

async function readBody(req: Request): Promise<Record<string, unknown>> {
  const body: unknown = await req.json().catch(() => null)
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
}

export async function handleSession(req: Request, env: Env, now = new Date()): Promise<Response> {
  const mode = accessMode(env)
  if (mode === 'not_configured') return fail('not_configured')
  const sample = !env.GOOGLE_PLACES_KEY
  if (req.method === 'GET') return json({ authed: hasSession(req, env, now), sample } satisfies SessionInfo)

  const { passcode } = await readBody(req)
  if (req.method !== 'POST' || typeof passcode !== 'string') return fail('bad_request')
  const signedIn: SessionInfo = { authed: true, sample }
  if (mode === 'open') return json(signedIn)

  const address = req.headers.get('x-real-ip') ?? 'unknown'
  if (isBlocked(address, now)) return fail('too_many_tries')
  if (!passcodeMatches(passcode, env)) {
    recordWrongTry(address, now)
    return fail('wrong_passcode')
  }
  return json(signedIn, 200, { 'Set-Cookie': createSession(env.SESSION_SECRET!, now) })
}

const NEAR_MILES = 5

type Search = { rects: Rect[]; keep: (shop: Shop) => boolean }

function isLatLng(value: unknown): value is LatLng {
  const { lat, lng } = (value ?? {}) as Partial<LatLng>
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat!) <= 90 && Math.abs(lng!) <= 180
}

function planSearch(body: Record<string, unknown>): Search | null {
  const city = CITIES.find((c) => c.id === body.city)
  if (city) return { rects: searchRects(city), keep: (s) => s.city === city.id }
  const { near } = body
  if (!isLatLng(near)) return null
  const area = rectAround(near, NEAR_MILES)
  return {
    rects: CITIES.some((c) => overlaps(c.rect, area)) ? splitRect(area, 2, 2) : [],
    keep: (s) => milesBetween(near, s.location) <= NEAR_MILES,
  }
}

const failFrom = (e: unknown) => fail(e instanceof GoogleError ? e.code : 'google_failed')

export async function handleShops(req: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  if (accessMode(env) === 'not_configured') return fail('not_configured')
  if (!hasSession(req, env, new Date())) return fail('unauthorized')
  const search = planSearch(await readBody(req))
  if (!search) return fail('bad_request')
  if (!env.GOOGLE_PLACES_KEY) {
    const shops = sampleShops(new Date()).filter((s) => isListed(s) && search.keep(s))
    return json({ shops, mayBeIncomplete: false, sample: true } satisfies ShopsResponse)
  }
  try {
    const { places, mayBeIncomplete } = await searchGoogle(search.rects, env.GOOGLE_PLACES_KEY, fetcher)
    const shops = places.map(toShop).filter((s): s is Shop => s !== null && isListed(s) && search.keep(s))
    return json({ shops, mayBeIncomplete, sample: false } satisfies ShopsResponse)
  } catch (e) {
    return failFrom(e)
  }
}

export async function handlePhoto(req: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  if (accessMode(env) === 'not_configured') return fail('not_configured')
  if (!hasSession(req, env, new Date())) return fail('unauthorized')
  const name = new URL(req.url).searchParams.get('name') ?? ''
  if (!env.GOOGLE_PLACES_KEY || !/^places\/[\w-]+\/photos\/[\w-]+$/.test(name)) return fail('bad_request')
  try {
    return json({ url: await photoUrl(name, env.GOOGLE_PLACES_KEY, fetcher) })
  } catch (e) {
    return failFrom(e)
  }
}
