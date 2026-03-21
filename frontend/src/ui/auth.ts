import api from '../api'

export type Role = 'dean' | 'faculty' | 'student'

export type MeResponse = {
  user: { id: number; name: string; email: string; role: Role }
}

const USER_KEY = 'auth_user'
const FETCH_CACHE_TTL_MS = 15_000
const fetchCache = new Map<string, { expiresAt: number; res: Response; bodyText: string }>()
const fetchInFlight = new Map<string, Promise<Response>>()

export function getToken() {
  return localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token') || ''
}

export function setToken(token: string, remember: boolean) {
  if (remember) {
    localStorage.setItem('auth_token', token)
    sessionStorage.removeItem('auth_token')
    return
  }
  sessionStorage.setItem('auth_token', token)
  localStorage.removeItem('auth_token')
}

export function setCachedUser(user: MeResponse['user'], remember: boolean) {
  const raw = JSON.stringify(user)
  if (remember) {
    localStorage.setItem(USER_KEY, raw)
    sessionStorage.removeItem(USER_KEY)
    return
  }
  sessionStorage.setItem(USER_KEY, raw)
  localStorage.removeItem(USER_KEY)
}

export function getCachedUser(): MeResponse['user'] | null {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as MeResponse['user']
  } catch {
    return null
  }
}

export function clearToken() {
  localStorage.removeItem('auth_token')
  sessionStorage.removeItem('auth_token')
  localStorage.removeItem(USER_KEY)
  sessionStorage.removeItem(USER_KEY)
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const token = getToken()
  const headers = new Headers(init.headers || {})
  headers.set('Accept', 'application/json')
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const method = (init.method || 'GET').toUpperCase()
  const canCache = method === 'GET' && !init.body
  const key = canCache ? `${path}::${token ? 'auth' : 'anon'}` : ''
  const now = Date.now()

  if (canCache) {
    const cached = fetchCache.get(key)
    if (cached && cached.expiresAt > now) {
      // Recreate a fresh Response so callers can still read the body.
      return new Response(cached.bodyText, {
        status: cached.res.status,
        statusText: cached.res.statusText,
        headers: cached.res.headers,
      })
    }
    const existing = fetchInFlight.get(key)
    if (existing) return existing
  }

  const p = fetch(path, { ...init, headers }).then(async (res) => {
    if (canCache) {
      try {
        const bodyText = await res.clone().text()
        fetchCache.set(key, { expiresAt: Date.now() + FETCH_CACHE_TTL_MS, res, bodyText })
      } catch {
        // ignore caching failures
      } finally {
        fetchInFlight.delete(key)
      }
    }
    return res
  })

  if (canCache) fetchInFlight.set(key, p)
  return p
}

export async function fetchMe(): Promise<MeResponse | null> {
  const token = getToken()
  if (!token) return null
  try {
    const res = await api.get('/api/me')
    return res.data as MeResponse
  } catch {
    return null
  }
}

export async function login(payload: { role: Role; identifier: string; password: string }) {
  const res = await api.post('/api/login', payload)
  return res.data
}

export async function logout() {
  try {
    await api.post('/api/logout')
  } finally {
    clearToken()
  }
}

