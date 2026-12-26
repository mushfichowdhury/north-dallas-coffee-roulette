import type { ApiError, ApiErrorCode, SessionInfo, ShopsRequest, ShopsResponse } from '../domain/types'

export class ApiFailure extends Error {
  constructor(readonly code: ApiErrorCode) {
    super(code)
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  try {
    const res = await fetch(url, init)
    const body: unknown = await res.json()
    if (res.ok) return body as T
    throw new ApiFailure((body as ApiError).error)
  } catch (e) {
    // Anything unexpected (offline, an HTML error page) reads as "couldn't load".
    throw e instanceof ApiFailure && e.code ? e : new ApiFailure('google_failed')
  }
}

const post = (body: unknown, signal?: AbortSignal): RequestInit => ({
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
})

export const getSession = () => request<SessionInfo>('/api/session')
export const signIn = (passcode: string) => request<SessionInfo>('/api/session', post({ passcode }))
export const fetchShops = (req: ShopsRequest, signal: AbortSignal) =>
  request<ShopsResponse>('/api/shops', post(req, signal))
export const fetchPhoto = async (name: string) =>
  (await request<{ url: string }>(`/api/photo?name=${encodeURIComponent(name)}`)).url
