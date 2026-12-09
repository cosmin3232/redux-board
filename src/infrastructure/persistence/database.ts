import Dexie, { type Transaction } from 'dexie'
import type { HistoryEntry } from '@/domain/history/history.types'
import type { Project } from '@/domain/projects/project.types'
import type { Task, TaskId } from '@/domain/tasks/task.types'
import type { Team } from '@/domain/teams/team.types'
import type { User } from '@/domain/users/user.types'
import * as seeds from '@/infrastructure/mocks/directory'
import { tasks as seedTasks } from '@/infrastructure/mocks/tasks'
import { upgradeLegacyBoard } from './legacyBoardUpgrade'
import { refreshRelationships } from './relationships'

interface TaskNumber { id: 'task'; lastNumber: number }

export const db = new Dexie('state-management-board')

let hadProjectDirectory = true
let usedLegacyMemberships = false
db.use({
  stack: 'dbcore',
  name: 'board-legacy-schema',
  create(core) {
    // Dexie builds the old core before adding tables and changing indexes.
    if (!core.schema.tables.some(({ name }) => name === 'taskNumbers')) {
      const projects = core.schema.tables.find(({ name }) => name === 'projects')
      hadProjectDirectory = projects !== undefined
      usedLegacyMemberships = projects?.indexes.some(({ keyPath }) => keyPath === 'workspaceId') ?? false
    }
    return core
  },
})

async function seedDirectory(tx: Transaction) {
  await Promise.all(Object.entries(seeds).map(([table, rows]) => tx.table(table).bulkAdd(rows)))
}

async function initializeTaskNumber(tx: Transaction) {
  const taskNumbers = tx.table<TaskNumber>('taskNumbers')
  const existing = await taskNumbers.get('task')
  const ids = await tx.table<Task, TaskId>('tasks').toCollection().primaryKeys()
  let lastNumber = Math.max(100, existing?.lastNumber ?? 0)
  for (const id of [...ids, ...seedTasks.map((task) => task.id)]) {
    const match = /^TASK-(\d+)$/.exec(id)
    if (match) lastNumber = Math.max(lastNumber, Number(match[1]))
  }
  await taskNumbers.put({ id: 'task', lastNumber })
}

// Preserve the legacy upgrade path for databases older than v13.
db.version(13).stores({
  tasks: 'id, projectId, statusId, taskOwner, teamId',
  projects: 'id',
  teams: 'id',
  users: 'id',
  taskNumbers: 'id',
  // Retain these legacy stores so their records survive the upgrade.
  workspaces: 'id',
  memberships: 'id, teamId, userId, &[teamId+userId]',
}).upgrade(async (tx) => {
  if (!hadProjectDirectory) await seedDirectory(tx)
  await upgradeLegacyBoard(tx, usedLegacyMemberships)
  await initializeTaskNumber(tx)
})

db.version(14).stores({ history: 'id, timestamp' })

export const taskTable = db.table<Task, TaskId>('tasks')
export const usersTable = db.table<User, string>('users')
export const projectsTable = db.table<Project, string>('projects')
export const teamsTable = db.table<Team, string>('teams')
export const taskNumbersTable = db.table<TaskNumber, TaskNumber['id']>('taskNumbers')
export const historyTable = db.table<HistoryEntry, string>('history')
export const boardWriteTables = [taskTable, usersTable, projectsTable, teamsTable, taskNumbersTable]

db.on('populate', async (tx) => {
  await seedDirectory(tx)
  await tx.table('tasks').bulkAdd(seedTasks)
  await initializeTaskNumber(tx)
  await refreshRelationships(tx)
})
