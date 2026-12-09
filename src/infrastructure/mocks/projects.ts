// A stable pseudo-random assignment keeps mock data consistent across reloads.
export const projectProfiles = [
  { id: 'project-1', name: 'Board project' },
  { id: 'project-2', name: 'Customer portal' },
  { id: 'project-3', name: 'Platform improvements' },
] as const

export function mockProjectId(taskId: string): string {
  let hash = 2166136261
  for (const character of taskId) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0
  }
  return projectProfiles[hash % projectProfiles.length].id
}
