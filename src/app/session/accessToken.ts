const accessTokenKey = 'state-management-board:access-token'

export function readAccessToken() {
  try {
    return globalThis.localStorage.getItem(accessTokenKey)
  } catch {
    return null
  }
}

export function saveAccessToken(token: string) {
  globalThis.localStorage.setItem(accessTokenKey, token)
}
