import type { Transaction } from 'dexie'
import type { Project } from '@/domain/projects/project.types'
import type { Task } from '@/domain/tasks/task.types'
import { isTaskStatus } from '@/domain/tasks/taskStatus'
import type { Team } from '@/domain/teams/team.types'
import type { User, UserRole } from '@/domain/users/user.types'
import { projects as seedProjects, users as seedUsers } from '@/infrastructure/mocks/directory'
import { tasks as seedTasks } from '@/infrastructure/mocks/tasks'
import { relationId, relationIds } from './relationIds'
import { refreshRelationships } from './relationships'

type LegacyTask = Partial<Omit<Task, 'taskOwner' | 'statusId' | 'parentId'>> & {
  id: string
  taskOwner?: unknown
  statusId?: string
  parentId?: string | null
  assigneeIds?: unknown
  labelIds?: unknown
  rank?: unknown
}
type LegacyProject = Project & { teamId?: unknown; workspaceId?: unknown }
type LegacyTeam = Team & { workspaceId?: unknown }
type LegacyUser = Omit<User, 'description' | 'title'> & { description?: string | null; title?: string; team?: unknown }
interface LegacyMembership { userId: string; teamId: string }

const legacyRoles: Partial<Record<string, UserRole>> = {
  'Product lead': 'lead', 'Frontend developer': 'engineer', 'Software developer': 'engineer', 'QA engineer': 'qa',
}

export async function upgradeLegacyBoard(tx: Transaction, usedLegacyMemberships: boolean) {
  const now = Date.now()
  const taskTable = tx.table<LegacyTask>('tasks')
  const projectTable = tx.table<LegacyProject, string>('projects')
  const teamTable = tx.table<LegacyTeam>('teams')
  const membershipsByUser = new Map<string, string[]>()
  if (usedLegacyMemberships) {
    for (const { userId, teamId } of await tx.table<LegacyMembership>('memberships').toArray()) {
      const teamIds = membershipsByUser.get(userId) ?? []
      teamIds.push(teamId)
      membershipsByUser.set(userId, teamIds)
    }
  }

  // Restore demo projects that legacy tasks still reference, leaving deleted, unused projects alone.
  const taskProjectIds = new Set(await taskTable.orderBy('projectId').keys())
  for (const project of seedProjects) {
    if (taskProjectIds.has(project.id) && !await projectTable.get(project.id)) {
      await projectTable.add({ ...project, createdAt: now, updatedAt: now })
    }
  }

  const teamIdsByProject = new Map<string, Set<string>>()
  await projectTable.toCollection().modify((project) => {
    project.createdAt ??= now
    project.updatedAt ??= project.createdAt
    project.assignedTeams = relationIds(project.assignedTeams ?? [project.teamId])
    teamIdsByProject.set(project.id, new Set(project.assignedTeams))
    delete project.workspaceId
    delete project.teamId
  })
  await teamTable.toCollection().modify((team) => {
    team.assignedProjects = relationIds(team.assignedProjects)
    for (const projectId of team.assignedProjects) teamIdsByProject.get(projectId)?.add(team.id)
    delete team.workspaceId
  })

  const demoEmails = new Map(seedUsers.map(({ id, email }) => [id, email]))
  await tx.table<LegacyUser>('users').toCollection().modify((user) => {
    user.assignedProjects = relationIds(user.assignedProjects)
    const inherited = new Set(user.assignedProjects.flatMap((id) => [...(teamIdsByProject.get(id) ?? [])]))
    user.directTeamIds = [...new Set([
      ...relationIds(user.directTeamIds),
      ...relationIds([user.team]),
      ...relationIds(user.assignedTeams).filter((id) => !inherited.has(id)),
      ...(membershipsByUser.get(user.id) ?? []),
    ])]
    delete user.team
    if (user.title && Object.hasOwn(legacyRoles, user.title)) user.title = legacyRoles[user.title]
    if (!['qa', 'engineer', 'product', 'lead'].includes(user.title ?? '')) delete user.title
    if (user.description === null) delete user.description
    user.email ??= demoEmails.get(user.id) ?? ''
    user.imgSrc ??= ''
  })

  const seedDescriptions = new Map(seedTasks.map(({ id, description }) => [id, description]))
  await taskTable.toCollection().modify((task) => {
    task.createdAt ??= now
    task.updatedAt ??= task.createdAt
    task.description ??= seedDescriptions.get(task.id) ?? ''
    task.tags ??= []
    task.teamId ??= null
    task.taskOwner = task.taskOwner === undefined ? relationIds(task.assigneeIds).at(-1) ?? null : relationId(task.taskOwner)
    task.label ??= relationIds(task.labelIds)[0] ?? ''
    const status = task.statusId === 'inProgress' ? 'progress' : task.statusId === 'inReview' ? 'review' : task.statusId ?? ''
    task.statusId = isTaskStatus(status) ? status : 'todo'
    if (task.parentId === null) delete task.parentId
    delete task.assigneeIds
    delete task.labelIds
    delete task.rank
  })

  await refreshRelationships(tx)
}
