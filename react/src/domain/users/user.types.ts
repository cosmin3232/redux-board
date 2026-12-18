export type UserType = 'admin' | 'user'
export type UserRole = 'qa' | 'engineer' | 'product' | 'lead'

export interface User {
  id: string
  name: string
  email: string
  imgSrc: string
  directTeamIds: Array<string>
  title?: UserRole
  description?: string
  createdAt: number
  updatedAt: number
  type: UserType
  assignedTasks: Array<string>
  assignedProjects: Array<string>
  assignedTeams: Array<string>
}
