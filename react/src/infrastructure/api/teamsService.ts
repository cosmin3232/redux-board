import { requireAdmin } from '@/app/session/currentUser'
import type { Team } from '@/domain/teams/team.types'
import type { CreateTeamInput, TeamChanges } from '@/domain/teams/team.commands'
import { changeIds, membershipUpdates, requireRecord, writeBoard } from '@/infrastructure/persistence/writeBoard'
import { v4 as uuidv4 } from 'uuid'

function editableFields(input: Partial<CreateTeamInput>) {
  const fields: Partial<CreateTeamInput> = {}
  if (input.name !== undefined) {
    fields.name = input.name.trim()
    if (!fields.name) throw new Error('Enter a name.')
  }
  if (input.description !== undefined) fields.description = input.description
  return fields
}

export const teamsService = {
  async createTeam(input: CreateTeamInput) {
    const name = input.name.trim()
    if (!name) throw new Error('Enter a name.')

    const team: Team = {
      ...editableFields(input), id: uuidv4(), name,

      assignedTasks: [], assignedUsers: [], assignedProjects: [],
    }
    return writeBoard('team.add', (board) => {
      board.teams.set(team.id, team)
      return team
    })
  },
  async updateTeam(id: string, { directUserIds, ...changes }: TeamChanges) {
    const fields = editableFields(changes)
    return writeBoard('team.update', ({ teams, users }) => {
      const current = requireRecord(teams, id, 'Team not found.')
      if (directUserIds) {
        const now = Date.now()
        for (const [userId, assigned] of membershipUpdates(directUserIds)) {
          const user = assigned ? requireRecord(users, userId, 'User not found.') : users.get(userId)
          if (!user || user.directTeamIds.includes(id) === assigned) continue
          user.directTeamIds = changeIds(user.directTeamIds, [id], !assigned)
          user.updatedAt = now
        }
      }
      Object.assign(current, fields)
      return current
    })
  },
  async deleteTeam(id: string) {
    requireAdmin()
    return writeBoard('team.delete', ({ teams, users }) => {
      requireRecord(teams, id, 'Team not found.')
      if ([...users.values()].some((user) => user.assignedTeams.includes(id))) {
        throw new Error("Move this team's members before deleting it.")
      }
      teams.delete(id)
      return id
    })
  },
}
