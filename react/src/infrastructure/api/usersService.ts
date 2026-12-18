import { requireAdmin } from '@/app/session/currentUser'
import type { User } from '@/domain/users/user.types'
import { applyMembershipChanges, membershipUpdates, requireRecord, writeBoard } from '@/infrastructure/persistence/writeBoard'
import { v4 as uuidv4 } from 'uuid'
import type { CreateUserInput, UserChanges } from '@/domain/users/user.commands'

function profileFields(input: Omit<UserChanges, 'directTeamIds' | 'assignedProjects'>) {
  const fields: Partial<Pick<User, 'name' | 'type' | 'title' | 'description' | 'email' | 'imgSrc'>> = {}
  if (input.name !== undefined) {
    fields.name = input.name.trim()
    if (!fields.name) throw new Error('Enter a name.')
  }
  if (input.type !== undefined) {
    if (!['admin', 'user'].includes(input.type)) throw new Error('Unknown user type.')
    fields.type = input.type
  }
  if (input.title != null) {
    if (!['qa', 'engineer', 'product', 'lead'].includes(input.title)) throw new Error('Unknown user role.')
    fields.title = input.title
  }
  if (input.description !== undefined) fields.description = input.description
  if (input.email !== undefined) fields.email = input.email.trim()
  if (input.imgSrc !== undefined) fields.imgSrc = input.imgSrc.trim()
  return fields
}

export const usersService = {
  async createUser(input: CreateUserInput) {
    const name = input.name.trim()
    if (!name) throw new Error('Enter a name.')
    const now = Date.now()
    const user: User = {
      email: '', imgSrc: '',
      ...profileFields(input), name, type: input.type,
      directTeamIds: [...new Set(input.directTeamIds ?? [])],
      id: uuidv4(), createdAt: now, updatedAt: now,
      assignedTasks: [], assignedProjects: [], assignedTeams: [],
    }
    return writeBoard('user.add', (board) => {
      for (const teamId of user.directTeamIds) requireRecord(board.teams, teamId, 'Team not found.')
      board.users.set(user.id, user)
      return user
    })
  },
  async updateUser(id: string, { directTeamIds, assignedProjects, ...changes }: UserChanges) {
    const fields = profileFields(changes)
    return writeBoard('user.update', ({ users, teams, projects }) => {
      const current = requireRecord(users, id, 'User not found.')
      const now = Date.now()
      if (directTeamIds) {
        for (const teamId of directTeamIds.addedIds) requireRecord(teams, teamId, 'Team not found.')
        current.directTeamIds = applyMembershipChanges(current.directTeamIds, directTeamIds)
      }
      if (assignedProjects) {
        for (const [projectId, assigned] of membershipUpdates(assignedProjects)) {
          const project = assigned ? requireRecord(projects, projectId, 'Project not found.') : projects.get(projectId)
          if (project && current.assignedProjects.includes(projectId) !== assigned) project.updatedAt = now
        }
        current.assignedProjects = applyMembershipChanges(current.assignedProjects, assignedProjects)
      }
      Object.assign(current, fields, { updatedAt: now })
      if (changes.title === null) delete current.title
      return current
    })
  },
  async deleteUser(id: string) {
    requireAdmin()
    return writeBoard('user.delete', ({ users }) => {
      users.delete(id)
      return id
    })
  },
}
