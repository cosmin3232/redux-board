import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import { readAccessToken, saveAccessToken } from '@/app/session/session'
import { createAppStore } from '@/app/store'
import { apiFetch } from './apiClient'
import { signIn } from './authService'
import { boardApi } from './boardApi'

const api = boardApi.injectEndpoints({
  endpoints: (build) => ({
    testProtectedResource: build.query<{ ok: boolean }, void>({
      query: () => '/protected',
    }),
  }),
})

const credentials = { identifier: 'demo@example.com', password: 'test-password' }
const fetchMock = vi.fn<(request: Request) => Promise<Response>>()

beforeEach(() => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })
  vi.stubEnv('VITE_API_BASE_URL', 'https://board.example.test/api')
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

test('sign-in stores the returned token and subsequent RTK Query requests send it as a bearer token', async () => {
  const store = createAppStore()
  saveAccessToken('previous.access.token')
  fetchMock.mockResolvedValueOnce(Response.json({ accessToken: 'new.access.token' }))
  fetchMock.mockResolvedValueOnce(Response.json({ ok: true }))

  try {
    await signIn(credentials)
    const [loginRequest] = fetchMock.mock.calls[0]
    expect(loginRequest.url).toBe('https://board.example.test/api/auth/login')
    expect(loginRequest.method).toBe('POST')
    expect(loginRequest.headers.has('Authorization')).toBe(false)
    expect(await loginRequest.json()).toEqual(credentials)
    expect(readAccessToken()).toBe('new.access.token')

    await expect(store.dispatch(api.endpoints.testProtectedResource.initiate()).unwrap()).resolves.toEqual({ ok: true })
    const [apiRequest] = fetchMock.mock.calls[1]
    expect(apiRequest.url).toBe('https://board.example.test/api/protected')
    expect(apiRequest.headers.get('Authorization')).toBe('Bearer new.access.token')
  } finally {
    store.dispatch(boardApi.util.resetApiState())
  }
})

test('the demo admin signs in locally and never supplies an API bearer token', async () => {
  vi.stubEnv('VITE_DEMO_USER_TYPE', undefined)
  saveAccessToken('previous.access.token')

  await signIn({ identifier: 'admin', password: 'admin' })
  expect(isCurrentUserAdmin()).toBe(true)
  expect(readAccessToken()).toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()

  fetchMock.mockResolvedValueOnce(Response.json({ ok: true }))
  await apiFetch('/protected')
  expect(fetchMock.mock.calls[0][0].headers.has('Authorization')).toBe(false)

  fetchMock.mockResolvedValueOnce(Response.json({ accessToken: 'new.access.token' }))
  await signIn(credentials)
  expect(isCurrentUserAdmin()).toBe(false)
  expect(readAccessToken()).toBe('new.access.token')
})

test('failed or malformed sign-in responses leave localStorage unchanged', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ message: 'Unauthorized' }, { status: 401 }))
  await expect(signIn({ identifier: 'admin', password: 'incorrect' })).rejects.toThrow('Incorrect username or password.')
  expect(readAccessToken()).toBeNull()

  fetchMock.mockResolvedValueOnce(Response.json({ accessToken: '' }))
  await expect(signIn(credentials)).rejects.toThrow('invalid access token')
  expect(readAccessToken()).toBeNull()
})

test('the client refuses requests that target another origin', async () => {
  saveAccessToken('saved.access.token')
  await expect(apiFetch('https://other.example.test/api/protected')).rejects.toThrow('configured API base URL')
  expect(fetchMock).not.toHaveBeenCalled()
})
