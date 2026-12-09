import { z } from 'zod'
import { saveAccessToken } from '@/app/session/accessToken'
import { apiFetch } from './apiClient'

const signInResponseSchema = z.object({
  accessToken: z.string().regex(/^[A-Za-z0-9._~+/-]+=*$/),
})

export async function signIn(credentials: { identifier: string; password: string }) {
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

  try {
    saveAccessToken(result.data.accessToken)
  } catch {
    throw new Error('Could not save your session. Check whether your browser allows local storage.')
  }
}
