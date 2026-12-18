import type { MembershipChanges } from '../membershipChanges'
import type { Project } from './project.types'

export type CreateProjectInput = Pick<Project, 'name' | 'description'>
export type ProjectChanges = Partial<CreateProjectInput> & {
  assignedUsers?: MembershipChanges
  assignedTeams?: MembershipChanges
}
