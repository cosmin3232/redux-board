import { z } from 'zod'
import { saveAccessToken, saveDemoAdminSession } from '@/app/session/session'
import { apiFetch } from './apiClient'

const signInResponseSchema = z.object({
  accessToken: z.string().regex(/^[A-Za-z0-9._~+/-]+=*$/),
})

interface Credentials {
  identifier: string
  password: string
}

async function requestAccessToken(credentials: Credentials) {
  let response: Response
  try {
    response = await apiFetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
      cache: 'no-store',
    }, { authenticated: false })
  } catch {
    throw new Error('Could not reach the sign-in server.')
  }

  if (response.status === 401) throw new Error('Incorrect username or password.')
  if (!response.ok) throw new Error('Could not sign in. Please try again.')

  const data: unknown = await response.json().catch(() => undefined)
  const result = signInResponseSchema.safeParse(data)
  if (!result.success) throw new Error('The sign-in server returned an invalid access token.')
  return result.data.accessToken
}

export async function signIn(credentials: Credentials) {
  const isDemoAdmin = credentials.identifier === 'admin' && credentials.password === 'admin'
  const token = isDemoAdmin ? null : await requestAccessToken(credentials)
  try {
    if (token === null) saveDemoAdminSession()
    else saveAccessToken(token)
  } catch {
    throw new Error('Could not save your session. Check whether your browser allows local storage.')
  }
}
