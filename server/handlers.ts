import type { ApiErrorCode, SessionInfo } from '../src/domain/types.js'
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
