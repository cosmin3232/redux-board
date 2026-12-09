// Accept both embedded records and IDs when upgrading older local databases.
export function relationId(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (value !== null && typeof value === 'object' && 'id' in value && typeof value.id === 'string') return value.id
  return null
}

export function relationIds(value: unknown): Array<string> {
  if (!Array.isArray(value)) return []
  return [...new Set(value.map(relationId).filter((id): id is string => id !== null))]
}
