import { requireAdmin } from '@/app/session/currentUser'
import type { Project } from '@/domain/projects/project.types'
import type { CreateProjectInput, ProjectChanges } from '@/domain/projects/project.commands'
import { applyMembershipChanges, changeIds, membershipUpdates, requireRecord, writeBoard } from '@/infrastructure/persistence/writeBoard'
import { v4 as uuidv4 } from 'uuid'

function editableFields(input: Partial<CreateProjectInput>) {
  const fields: Partial<CreateProjectInput> = {}
  if (input.name !== undefined) {
    fields.name = input.name.trim()
    if (!fields.name) throw new Error('Enter a name.')
  }
  if (input.description !== undefined) fields.description = input.description
  return fields
}

export const projectsService = {
  async createProject(input: CreateProjectInput) {
    const name = input.name.trim()
    if (!name) throw new Error('Enter a name.')
    const now = Date.now()
    const project: Project = {
      ...editableFields(input), id: uuidv4(), name,
      createdAt: now, updatedAt: now,
      assignedTasks: [], assignedUsers: [], assignedTeams: [],
    }
    return writeBoard('project.add', (board) => {
      board.projects.set(project.id, project)
      return project
    })
  },
  async updateProject(id: string, { assignedUsers, assignedTeams, ...changes }: ProjectChanges) {
    const fields = editableFields(changes)
    return writeBoard('project.update', ({ projects, teams, users }) => {
      const current = requireRecord(projects, id, 'Project not found.')
      const now = Date.now()
      if (assignedUsers) {
        for (const [userId, assigned] of membershipUpdates(assignedUsers)) {
          const user = assigned ? requireRecord(users, userId, 'User not found.') : users.get(userId)
          if (!user || user.assignedProjects.includes(id) === assigned) continue
          user.assignedProjects = changeIds(user.assignedProjects, [id], !assigned)
          user.updatedAt = now
        }
      }
      if (assignedTeams) {
        // Reconciliation reads both sides of the project-team relation.
        for (const [teamId, assigned] of membershipUpdates(assignedTeams)) {
          const team = assigned ? requireRecord(teams, teamId, 'Team not found.') : teams.get(teamId)
          if (team && team.assignedProjects.includes(id) !== assigned) {
            team.assignedProjects = changeIds(team.assignedProjects, [id], !assigned)
          }
        }
        current.assignedTeams = applyMembershipChanges(current.assignedTeams, assignedTeams)
      }
      Object.assign(current, fields, { updatedAt: now })
      return current
    })
  },
  async deleteProject(id: string) {
    requireAdmin()
    return writeBoard('project.delete', ({ projects, tasks }) => {
      requireRecord(projects, id, 'Project not found.')
      if ([...tasks.values()].some((task) => task.projectId === id)) {
        throw new Error("Move or delete this project's tasks before deleting it.")
      }
      projects.delete(id)
      return id
    })
  },
}
