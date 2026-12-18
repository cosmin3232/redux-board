import { readSessionKind } from './session'
import { environment } from '@/environment'

export function isCurrentUserAdmin() {
  return readSessionKind() === 'demo-admin' || (readSessionKind() === 'api' && environment.demoUserType === 'admin')
}

export function requireAdmin() {
  if (!isCurrentUserAdmin()) throw new Error('Administrator access is required.')
}
