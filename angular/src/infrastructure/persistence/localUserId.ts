import { v4 as uuid } from 'uuid'

const storageKey = 'state-management-board:local-user'
let fallbackUserId: string | undefined

export function getLocalUserId() {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (stored) return stored

    const userId = fallbackUserId ?? uuid()
    window.localStorage.setItem(storageKey, userId)
    return userId
  } catch {
    return fallbackUserId ??= uuid()
  }
}
