import { changeIds, requireRecord, writeBoard } from '@/infrastructure/persistence/writeBoard'
import type {
  AssignUsersToProjectInput, AssignProjectsToUserInput, UserProjectAssignmentResult,
} from '@/domain/users/user-project.commands'

function changeAssignments(userIds: string[], projectIds: string[], remove = false) {
  return writeBoard<UserProjectAssignmentResult>(remove ? 'project.unassign-user' : 'project.assign-user', ({ users, projects, teams }) => {
    const affectedUsers = [...new Set(userIds)].map((id) => requireRecord(users, id, 'User not found.'))
    const affectedProjects = [...new Set(projectIds)].map((id) => requireRecord(projects, id, 'Project not found.'))
    const now = Date.now()
    for (const user of affectedUsers) {
      user.assignedProjects = changeIds(user.assignedProjects, projectIds, remove)
      user.updatedAt = now
    }
    for (const project of affectedProjects) project.updatedAt = now
    return { users: [...users.values()], projects: [...projects.values()], teams: [...teams.values()] }
  })
}

export const userProjectService = {
  unassignUsersFromProject({ projectId, userIds }: AssignUsersToProjectInput) {
    return changeAssignments(userIds, [projectId], true)
  },
  unassignProjectsFromUser({ userId, projectIds }: AssignProjectsToUserInput) {
    return changeAssignments([userId], projectIds, true)
  },
  assignUsersToProject({ projectId, userIds }: AssignUsersToProjectInput) {
    return changeAssignments(userIds, [projectId])
  },
  assignProjectsToUser({ userId, projectIds }: AssignProjectsToUserInput) {
    return changeAssignments([userId], projectIds)
  },
}
