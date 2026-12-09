import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { projectsApi } from '@/features/projects/state/projects.api'
import { tasksApi } from '@/features/tasks/state/tasks.api'
import { selectTaskById } from '@/features/tasks/state/tasks.selectors'
import { teamsApi } from '@/features/teams/state/teams.api'
import { usersApi } from '@/features/users/state/users.api'
import { boardApi } from '@/infrastructure/api/boardApi'
import { historyService } from '@/infrastructure/api/historyService'
import { db, historyTable, projectsTable, taskTable, teamsTable, usersTable } from '@/infrastructure/persistence/database'
import { getLocalUserId } from '@/infrastructure/persistence/localUserId'
import { createAppStore } from './index'

let store: ReturnType<typeof createAppStore>
const tasks = tasksApi.endpoints

beforeEach(async () => {
  vi.stubEnv('VITE_DEMO_USER_TYPE', 'admin')
  store = createAppStore()
  await db.open()
})

afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  store.dispatch(boardApi.util.resetApiState())
  await db.delete()
})

test('posts unique history entries and reads them newest first after reopening IndexedDB', async () => {
  const timestamp = Date.UTC(2026, 11, 6, 10)
  const now = vi.spyOn(Date, 'now').mockReturnValue(timestamp)
  const first = await historyService.post({ userId: 'user-1', action: 'task.add' })
  now.mockReturnValue(timestamp + 1000)
  const second = await historyService.post({ userId: 'user-2', action: 'task.move-status' })
  now.mockRestore()
  db.close()
  await db.open()

  expect(first).toMatchObject({ userId: 'user-1', action: 'task.add', timestamp })
  expect(second).toMatchObject({ userId: 'user-2', action: 'task.move-status', timestamp: timestamp + 1000 })
  for (const { id } of [first, second]) {
    expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
  }
  expect(first.id).not.toBe(second.id)
  expect(await historyService.get()).toEqual([second, first])
})

test('records successful board writes and rolls back a task move when the history write fails', async () => {
  const project = await store.dispatch(projectsApi.endpoints.createProject.initiate({ name: 'History project' })).unwrap()
  const task = await store.dispatch(tasks.createTask.initiate({ projectId: project.id, title: 'History task' })).unwrap()
  const historyBefore = await historyService.get()
  expect(historyBefore.map(({ action }) => action).sort()).toEqual(['project.add', 'task.add'])

  const failHistoryWrite = () => { throw new Error('History write failed.') }
  historyTable.hook('creating', failHistoryWrite)
  try {
    await expect(store.dispatch(tasks.updateTaskStatus.initiate({ id: task.id, statusId: 'review' })).unwrap())
      .rejects.toBe('History write failed.')
  } finally {
    historyTable.hook('creating').unsubscribe(failHistoryWrite)
  }

  expect(selectTaskById(store.getState(), task.id)?.statusId).toBe('todo')
  expect(await taskTable.get(task.id)).toMatchObject({ statusId: 'todo' })
  expect(await historyService.get()).toEqual(historyBefore)

  await store.dispatch(tasks.updateTaskStatus.initiate({ id: task.id, statusId: 'review' })).unwrap()
  await store.dispatch(tasks.deleteTask.initiate(task.id)).unwrap()
  const historyAfter = await historyService.get()
  expect(historyAfter.map(({ action }) => action).sort())
    .toEqual(['project.add', 'task.add', 'task.delete', 'task.move-status'])
  expect(new Set(historyAfter.map(({ userId }) => userId))).toEqual(new Set([getLocalUserId()]))
})

test('only admins can read history or delete tasks, projects, teams, and users', async () => {
  vi.stubEnv('VITE_DEMO_USER_TYPE', undefined)
  const projects = projectsApi.endpoints
  const teams = teamsApi.endpoints
  const users = usersApi.endpoints
  const project = await store.dispatch(projects.createProject.initiate({ name: 'Permission project' })).unwrap()
  const team = await store.dispatch(teams.createTeam.initiate({ name: 'Permission team' })).unwrap()
  const user = await store.dispatch(users.createUser.initiate({ name: 'Permission user', type: 'user' })).unwrap()
  const task = await store.dispatch(tasks.createTask.initiate({ projectId: project.id, title: 'Permission task' })).unwrap()

  const denied = 'Administrator access is required.'
  await expect(historyService.get()).rejects.toThrow(denied)
  await expect(store.dispatch(tasks.deleteTask.initiate(task.id)).unwrap()).rejects.toBe(denied)
  await expect(store.dispatch(projects.deleteProject.initiate(project.id)).unwrap()).rejects.toBe(denied)
  await expect(store.dispatch(teams.deleteTeam.initiate(team.id)).unwrap()).rejects.toBe(denied)
  await expect(store.dispatch(users.deleteUser.initiate(user.id)).unwrap()).rejects.toBe(denied)
  expect(await taskTable.get(task.id)).toBeDefined()
  expect(await projectsTable.get(project.id)).toBeDefined()
  expect(await teamsTable.get(team.id)).toBeDefined()
  expect(await usersTable.get(user.id)).toBeDefined()

  vi.stubEnv('VITE_DEMO_USER_TYPE', 'admin')
  expect((await historyService.get()).map(({ action }) => action).sort())
    .toEqual(['project.add', 'task.add', 'team.add', 'user.add'])
  await store.dispatch(tasks.deleteTask.initiate(task.id)).unwrap()
  await store.dispatch(projects.deleteProject.initiate(project.id)).unwrap()
  await store.dispatch(teams.deleteTeam.initiate(team.id)).unwrap()
  await store.dispatch(users.deleteUser.initiate(user.id)).unwrap()
  expect(await taskTable.get(task.id)).toBeUndefined()
  expect(await projectsTable.get(project.id)).toBeUndefined()
  expect(await teamsTable.get(team.id)).toBeUndefined()
  expect(await usersTable.get(user.id)).toBeUndefined()
})
