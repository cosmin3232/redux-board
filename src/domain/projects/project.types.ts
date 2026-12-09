export interface Project {
  id: string
  name: string
  description?: string
  createdAt: number
  updatedAt: number
  assignedTasks: Array<string>
  assignedUsers: Array<string>
  assignedTeams: Array<string>
}
