import { changeIds, requireRecord, writeBoard } from '@/infrastructure/persistence/writeBoard'
import type { UserTeamInput } from '@/domain/users/user-team.commands'
import type { UserProjectAssignmentResult } from '@/domain/users/user-project.commands'

function change({ userId, teamIds }: UserTeamInput, remove: boolean) {
  return writeBoard<UserProjectAssignmentResult>(remove ? 'team.unassign-user' : 'team.assign-user', ({ users, teams, projects }) => {
    const user = requireRecord(users, userId, 'User not found.')
    for (const id of teamIds) requireRecord(teams, id, 'Team not found.')
    user.directTeamIds = changeIds(user.directTeamIds, teamIds, remove)
    user.updatedAt = Date.now()
    return { users: [...users.values()], teams: [...teams.values()], projects: [...projects.values()] }
  })
}

export const userTeamService = {
  assignTeamsToUser: (input: UserTeamInput) => change(input, false),
  unassignTeamsFromUser: (input: UserTeamInput) => change(input, true),
}
