const sessionKey = 'state-management-board:access-token'
// The colon keeps the local marker outside the supported bearer token format.
const demoAdminSession = 'demo:admin'

function readStoredSession() {
  try {
    return globalThis.localStorage.getItem(sessionKey)
  } catch {
    return null
  }
}

export function readSessionKind() {
  const session = readStoredSession()
  if (session === demoAdminSession) return 'demo-admin'
  return session?.trim() ? 'api' : null
}

export function readAccessToken() {
  const session = readStoredSession()
  return session === demoAdminSession ? null : session
}

export function saveAccessToken(token: string) {
  globalThis.localStorage.setItem(sessionKey, token)
}

export function saveDemoAdminSession() {
  globalThis.localStorage.setItem(sessionKey, demoAdminSession)
}
