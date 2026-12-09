export interface Team {
  id: string
  name: string
  description?: string
  assignedTasks: Array<string>
  assignedUsers: Array<string>
  assignedProjects: Array<string>
}
