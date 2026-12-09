export interface MembershipChanges {
  addedIds: string[]
  removedIds: string[]
}

export function getMembershipChanges(before: readonly string[], after: readonly string[]): MembershipChanges | undefined {
  const previous = new Set(before)
  const selected = new Set(after)
  const addedIds = [...selected].filter((id) => !previous.has(id))
  const removedIds = [...previous].filter((id) => !selected.has(id))
  if (addedIds.length || removedIds.length) return { addedIds, removedIds }
}
