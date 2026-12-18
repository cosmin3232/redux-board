import type { Project } from './project.types'
import type { Team } from '@/domain/teams/team.types'
import type { User } from '@/domain/users/user.types'

export interface AssignTeamsToProjectInput {
  projectId: string
  teamIds: string[]
}

export interface AssignProjectsToTeamInput {
  teamId: string
  projectIds: string[]
}

export interface ProjectTeamAssignmentResult {
  projects: Project[]
  teams: Team[]
  users: User[]
}
