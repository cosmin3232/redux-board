import type { ProjectTeamAssignmentResult } from '@/domain/projects/project-team.commands'

export interface AssignUsersToProjectInput {
  projectId: string
  userIds: string[]
}

export interface AssignProjectsToUserInput {
  userId: string
  projectIds: string[]
}

export type UserProjectAssignmentResult = ProjectTeamAssignmentResult
