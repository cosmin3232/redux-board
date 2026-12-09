import { fetchBaseQuery, type BaseQueryFn, type FetchArgs } from '@reduxjs/toolkit/query'
import { readAccessToken } from '@/app/session/accessToken'

function resolveApiUrl(path: string) {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '/api'
  const baseUrl = new URL(configuredUrl, globalThis.location?.origin)
  baseUrl.pathname = baseUrl.pathname.replace(/\/*$/, '/')
  const url = new URL(path.replace(/^\//, ''), baseUrl)

  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== baseUrl.origin ||
    !url.pathname.startsWith(baseUrl.pathname)) {
    throw new Error('API requests must use the configured API base URL.')
  }
  return url
}

function sendApiRequest(input: RequestInfo | URL, init?: RequestInit, authenticated = true) {
  const request = new Request(input, { ...init, redirect: 'error' })
  const token = authenticated ? readAccessToken() : null
  if (token) request.headers.set('Authorization', `Bearer ${token}`)
  else request.headers.delete('Authorization')
  return fetch(request)
}

export async function apiFetch(path: string, init?: RequestInit, { authenticated = true } = {}) {
  return sendApiRequest(resolveApiUrl(path), init, authenticated)
}

const httpBaseQuery = fetchBaseQuery({ fetchFn: sendApiRequest })

export const apiBaseQuery: BaseQueryFn<string | FetchArgs, unknown, string> = async (input, api, extraOptions) => {
  const args = typeof input === 'string' ? { url: input } : input
  let url: URL
  try {
    url = resolveApiUrl(args.url)
  } catch {
    return { error: 'Invalid API URL. Check VITE_API_BASE_URL and the endpoint path.' }
  }

  const result = await httpBaseQuery({ ...args, url: url.href }, api, extraOptions)
  if (result.error) {
    return {
      error: typeof result.error.status === 'number'
        ? `API request failed (${result.error.status}).`
        : result.error.error,
    }
  }
  return { data: result.data, meta: result.meta }
}
