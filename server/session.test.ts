// @vitest-environment node
import { handleSession } from './handlers.js'
import { createSession, hasSession, resetTries, type Env } from './session.js'

const env: Env = { GOOGLE_PLACES_KEY: 'key', APP_PASSCODE: 'plenty of beans', SESSION_SECRET: 'a-long-secret' }
const now = new Date('2026-12-26T18:00:00Z')
const later = (ms: number) => new Date(now.getTime() + ms)
const DAY = 86_400_000
const URL = 'https://app.test/api/session'

const post = (body: string, ip = '1.1.1.1') =>
  new Request(URL, { method: 'POST', body, headers: { 'x-real-ip': ip } })
const enter = (passcode: string, ip?: string, at = now) =>
  handleSession(post(JSON.stringify({ passcode }), ip), env, at)
const withCookie = (setCookie: string) =>
  new Request(URL, { headers: { cookie: `other=1; ${setCookie.split(';')[0]}` } })

beforeEach(resetTries)

test('the right passcode signs you in for 30 days', async () => {
  const res = await enter('plenty of beans')
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ authed: true, sample: false })
  expect(res.headers.get('cache-control')).toBe('no-store')
  const cookie = res.headers.get('set-cookie')!
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=2592000']) expect(cookie).toContain(part)
  expect(await (await handleSession(withCookie(cookie), env, later(DAY))).json()).toEqual({ authed: true, sample: false })
})

test('a wrong passcode is refused without a cookie', async () => {
  const res = await enter('decaf')
  expect(res.status).toBe(401)
  expect(await res.json()).toEqual({ error: 'wrong_passcode' })
  expect(res.headers.get('set-cookie')).toBeNull()
})

test('the sixth try in 15 minutes is blocked, for that address only', async () => {
  for (let i = 0; i < 5; i++) expect((await enter('decaf')).status).toBe(401)
  const blocked = await enter('plenty of beans')
  expect(blocked.status).toBe(429)
  expect(await blocked.json()).toEqual({ error: 'too_many_tries' })
  expect((await enter('plenty of beans', '2.2.2.2')).status).toBe(200)
  expect((await enter('plenty of beans', '1.1.1.1', later(15 * 60_000 + 1))).status).toBe(200)
})

test('forged and expired cookies are refused', () => {
  const cookie = createSession(env.SESSION_SECRET!, now)
  expect(hasSession(withCookie(cookie), env, later(30 * DAY - 1000))).toBe(true)
  expect(hasSession(withCookie(cookie), env, later(30 * DAY + 1000))).toBe(false)
  expect(hasSession(withCookie(createSession('another-secret', now)), env, now)).toBe(false)
  const [name, value] = cookie.split(';')[0].split('=')
  const [expiry, signature] = value.split('.')
  expect(hasSession(withCookie(`${name}=${Number(expiry) + DAY}.${signature}`), env, now)).toBe(false)
  expect(hasSession(withCookie(`${name}=garbage`), env, now)).toBe(false)
  expect(hasSession(new Request(URL), env, now)).toBe(false)
})

test.each([{ APP_PASSCODE: '' }, { SESSION_SECRET: undefined }])('a live key without %o refuses everyone', async (missing) => {
  const broken = { ...env, ...missing }
  const res = await handleSession(new Request(URL), broken, now)
  expect(res.status).toBe(500)
  expect(await res.json()).toEqual({ error: 'not_configured' })
  expect(hasSession(withCookie(createSession(env.SESSION_SECRET!, now)), broken, now)).toBe(false)
})

test('sample mode without a passcode is open', async () => {
  expect(await (await handleSession(new Request(URL), {}, now)).json()).toEqual({ authed: true, sample: true })
})

test('sample mode with a passcode still asks for it', async () => {
  const sample = { ...env, GOOGLE_PLACES_KEY: '' }
  expect(await (await handleSession(new Request(URL), sample, now)).json()).toEqual({ authed: false, sample: true })
})

test.each(['not json', '{}', '{"passcode":5}', 'null'])('rejects a malformed body: %s', async (body) => {
  const res = await handleSession(post(body), env, now)
  expect(res.status).toBe(400)
  expect(await res.json()).toEqual({ error: 'bad_request' })
})
