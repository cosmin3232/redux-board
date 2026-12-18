import type { Table, Transaction } from 'dexie'
import type { Task } from '@/domain/tasks/task.types'
import type { User } from '@/domain/users/user.types'
import type { Project } from '@/domain/projects/project.types'
import type { Team } from '@/domain/teams/team.types'

export interface BoardRecords {
  tasks: Map<string, Task>
  users: Map<string, User>
  projects: Map<string, Project>
  teams: Map<string, Team>
}

export interface EntityChanges<T> {
  upserts: T[]
  removedIds: string[]
}

export interface BoardChanges {
  tasks: EntityChanges<Task>
  users: EntityChanges<User>
  projects: EntityChanges<Project>
  teams: EntityChanges<Team>
}

export function hasBoardChanges(changes: BoardChanges) {
  return Object.values(changes).some(({ upserts, removedIds }) => upserts.length || removedIds.length)
}

async function readRecords<T extends { id: string }>(table: Table<T, string>) {
  const rows = await table.toArray()
  return new Map(rows.map((row) => [row.id, row]))
}

export async function readBoard(tx: Transaction): Promise<BoardRecords> {
  const [tasks, users, projects, teams] = await Promise.all([
    readRecords(tx.table<Task, string>('tasks')),
    readRecords(tx.table<User, string>('users')),
    readRecords(tx.table<Project, string>('projects')),
    readRecords(tx.table<Team, string>('teams')),
  ])
  return { tasks, users, projects, teams }
}

function sameValue(before: unknown, after: unknown) {
  return Object.is(before, after) ||
    (Array.isArray(before) && Array.isArray(after) &&
      before.length === after.length && before.every((value, index) => Object.is(value, after[index])))
}

// Board records contain scalars and arrays of IDs.
function sameRecord<T extends object>(before: T, after: T) {
  const keys = Object.keys(after) as (keyof T)[]
  return Object.keys(before).length === keys.length &&
    keys.every((key) => Object.hasOwn(before, key) && sameValue(before[key], after[key]))
}

async function persistRecords<T extends { id: string }>(
  table: Table<T, string>, before: Map<string, T>, after: Map<string, T>,
): Promise<EntityChanges<T>> {
  const removedIds = [...before.keys()].filter((id) => !after.has(id))
  const upserts = [...after.values()].filter((record) => {
    const previous = before.get(record.id)
    return previous === undefined || !sameRecord(previous, record)
  })
  if (removedIds.length) await table.bulkDelete(removedIds)
  if (upserts.length) await table.bulkPut(upserts)
  return { upserts, removedIds }
}

export async function persistBoard(tx: Transaction, before: BoardRecords, after: BoardRecords): Promise<BoardChanges> {
  const [tasks, users, projects, teams] = await Promise.all([
    persistRecords(tx.table<Task, string>('tasks'), before.tasks, after.tasks),
    persistRecords(tx.table<User, string>('users'), before.users, after.users),
    persistRecords(tx.table<Project, string>('projects'), before.projects, after.projects),
    persistRecords(tx.table<Team, string>('teams'), before.teams, after.teams),
  ])
  return { tasks, users, projects, teams }
}
