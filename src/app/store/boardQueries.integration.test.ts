import { afterEach, beforeEach, expect, test } from 'vitest'
import { projectsApi } from '@/features/projects/state/projects.api'
import { selectAllProjects } from '@/features/projects/state/projects.selectors'
import { tasksApi } from '@/features/tasks/state/tasks.api'
import { selectAllTasks, selectTaskById } from '@/features/tasks/state/tasks.selectors'
import { teamsApi } from '@/features/teams/state/teams.api'
import { selectAllTeams } from '@/features/teams/state/teams.selectors'
import { usersApi } from '@/features/users/state/users.api'
import { selectAllUsers } from '@/features/users/state/users.selectors'
import { boardApi } from '@/infrastructure/api/boardApi'
import { db, projectsTable, taskTable, teamsTable, usersTable } from '@/infrastructure/persistence/database'
import { createAppStore } from './index'

let store: ReturnType<typeof createAppStore>
const tasks = tasksApi.endpoints

beforeEach(async () => {
  store = createAppStore()
  await db.open()
})

afterEach(async () => {
  store.dispatch(boardApi.util.resetApiState())
  await db.delete()
})

test('all four queries hydrate a fresh store from IndexedDB', async () => {
  const project = await store.dispatch(projectsApi.endpoints.createProject.initiate({ name: 'Persisted project' })).unwrap()
  const team = await store.dispatch(teamsApi.endpoints.createTeam.initiate({ name: 'Persisted team' })).unwrap()
  const user = await store.dispatch(usersApi.endpoints.createUser.initiate({ name: 'Persisted owner', type: 'user' })).unwrap()
  const task = await store.dispatch(tasks.createTask.initiate({
    projectId: project.id, teamId: team.id, taskOwner: user.id, title: 'Persisted task',
  })).unwrap()

  store.dispatch(boardApi.util.resetApiState())
  db.close()
  await db.open()
  store = createAppStore()
  expect(selectAllTasks(store.getState())).toEqual([])

  await Promise.all([
    store.dispatch(tasks.fetchAllTasks.initiate()).unwrap(),
    store.dispatch(projectsApi.endpoints.fetchAllProjects.initiate()).unwrap(),
    store.dispatch(teamsApi.endpoints.fetchAllTeams.initiate()).unwrap(),
    store.dispatch(usersApi.endpoints.fetchAllUsers.initiate()).unwrap(),
  ])

  const state = store.getState()
  expect(selectAllTasks(state)).toContainEqual(task)
  expect(selectAllTasks(state)).toEqual(await taskTable.toArray())
  expect(selectAllProjects(state)).toEqual(await projectsTable.toArray())
  expect(selectAllTeams(state)).toEqual(await teamsTable.toArray())
  expect(selectAllUsers(state)).toEqual(await usersTable.toArray())
})

test('a failed task refetch preserves the loaded entities and a retry publishes fresh data', async () => {
  const query = store.dispatch(tasks.fetchAllTasks.initiate())
  await query.unwrap()
  const before = store.getState().tasks
  const [task] = selectAllTasks(store.getState())
  await taskTable.update(task.id, { title: 'Saved outside this store' })

  const failRead = () => { throw new Error('Task read failed.') }
  taskTable.hook('reading', failRead)
  try {
    await expect(query.refetch().unwrap()).rejects.toBe('Could not load tasks.')
  } finally {
    taskTable.hook('reading').unsubscribe(failRead)
  }
  expect(tasks.fetchAllTasks.select()(store.getState())).toMatchObject({
    isError: true, error: 'Could not load tasks.',
  })
  expect(store.getState().tasks).toBe(before)

  await query.refetch().unwrap()

  expect(tasks.fetchAllTasks.select()(store.getState()).isSuccess).toBe(true)
  expect(selectTaskById(store.getState(), task.id)).toMatchObject({ title: 'Saved outside this store' })
})
