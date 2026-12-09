import type { UserType } from '@/domain/users/user.types'

export function getCurrentUserType(): UserType {
  return import.meta.env.VITE_DEMO_USER_TYPE === 'admin' ? 'admin' : 'user'
}

export function isCurrentUserAdmin() {
  return getCurrentUserType() === 'admin'
}

export function requireAdmin() {
  if (!isCurrentUserAdmin()) throw new Error('Administrator access is required.')
}
