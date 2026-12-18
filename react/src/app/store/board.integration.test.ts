import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { projectsApi } from '@/features/projects/state/projects.api'
import { selectProjectById } from '@/features/projects/state/projects.selectors'
import { tasksApi } from '@/features/tasks/state/tasks.api'
import { selectBoardColumns, selectSubtasks, selectTaskById, selectTasksForProject } from '@/features/tasks/state/tasks.selectors'
import { teamsApi } from '@/features/teams/state/teams.api'
import { selectTeamById } from '@/features/teams/state/teams.selectors'
import { usersApi } from '@/features/users/state/users.api'
import { selectUserById } from '@/features/users/state/users.selectors'
import { boardApi } from '@/infrastructure/api/boardApi'
import { db, projectsTable, taskNumbersTable, taskTable, teamsTable, usersTable } from '@/infrastructure/persistence/database'
import { createAppStore } from './index'

let store: ReturnType<typeof createAppStore>

beforeEach(async () => {
  store = createAppStore()
  await db.open()
  const options = { subscribe: false }
  await Promise.all([
    store.dispatch(tasksApi.endpoints.fetchAllTasks.initiate(undefined, options)).unwrap(),
    store.dispatch(projectsApi.endpoints.fetchAllProjects.initiate(undefined, options)).unwrap(),
    store.dispatch(usersApi.endpoints.fetchAllUsers.initiate(undefined, options)).unwrap(),
  ])
})

afterEach(async () => {
  vi.unstubAllEnvs()
  store.dispatch(boardApi.util.resetApiState())
  await db.delete()
})

function createProject(name: string) {
  return store.dispatch(projectsApi.endpoints.createProject.initiate({ name })).unwrap()
}

function createTask(projectId: string, title: string, taskOwner: string | null = null) {
  return store.dispatch(tasksApi.endpoints.createTask.initiate({ projectId, title, taskOwner })).unwrap()
}

test('moves a task hierarchy with its parent and detaches a subtask moved independently', async () => {
  const source = await createProject('Source project')
  const destination = await createProject('Destination project')
  const parent = await createTask(source.id, 'Parent task')
  const child = await createTask(source.id, 'Child task')
  const grandchild = await createTask(source.id, 'Grandchild task')
  await store.dispatch(tasksApi.endpoints.updateTask.initiate({
    id: child.id, changes: { parentId: parent.id },
  })).unwrap()
  await store.dispatch(tasksApi.endpoints.updateTask.initiate({
    id: grandchild.id, changes: { parentId: child.id },
  })).unwrap()

  await store.dispatch(projectsApi.endpoints.unassignTasksFromProject.initiate({
    projectId: source.id, destinationProjectId: destination.id, taskIds: [parent.id],
  })).unwrap()

  expect(selectTasksForProject(store.getState(), source.id)).toEqual([])
  expect(selectTasksForProject(store.getState(), destination.id).map(({ id }) => id).sort())
    .toEqual([parent.id, child.id, grandchild.id].sort())
  expect(await taskTable.get(child.id)).toMatchObject({ projectId: destination.id, parentId: parent.id })
  expect(await taskTable.get(grandchild.id)).toMatchObject({ projectId: destination.id, parentId: child.id })

  await store.dispatch(projectsApi.endpoints.unassignTasksFromProject.initiate({
    projectId: destination.id, destinationProjectId: source.id, taskIds: [child.id],
  })).unwrap()

  const state = store.getState()
  expect(selectSubtasks(state, parent.id)).toEqual([])
  expect(selectTaskById(state, parent.id)).toMatchObject({ projectId: destination.id, childrenTasks: [] })
  expect(selectTaskById(state, child.id)).toMatchObject({ projectId: source.id })
  expect(await taskTable.get(child.id)).not.toHaveProperty('parentId')
  expect(await taskTable.get(grandchild.id)).toMatchObject({ projectId: source.id, parentId: child.id })
})

test('reassigns both users and rolls back a failed reassignment in Redux and IndexedDB', async () => {
  const project = await createProject('Assignment project')
  const previous = await store.dispatch(usersApi.endpoints.createUser.initiate({ name: 'Previous owner', type: 'user' })).unwrap()
  const next = await store.dispatch(usersApi.endpoints.createUser.initiate({ name: 'New owner', type: 'user' })).unwrap()
  const task = await createTask(project.id, 'Task to reassign', previous.id)

  await store.dispatch(tasksApi.endpoints.assignTask.initiate({ taskId: task.id, userId: next.id })).unwrap()

  const stateAfterAssignment = store.getState()
  const savedTask = selectTaskById(stateAfterAssignment, task.id)
  const savedUsers = [selectUserById(stateAfterAssignment, previous.id), selectUserById(stateAfterAssignment, next.id)]
  expect(savedTask?.taskOwner).toBe(next.id)
  expect(savedUsers[0]?.assignedTasks).toEqual([])
  expect(savedUsers[1]?.assignedTasks).toEqual([task.id])
  expect(await taskTable.get(task.id)).toEqual(savedTask)
  expect(await usersTable.bulkGet([previous.id, next.id])).toEqual(savedUsers)

  const failUserWrite = () => { throw new Error('Assigned user write failed.') }
  usersTable.hook('updating', failUserWrite)
  try {
    await expect(store.dispatch(tasksApi.endpoints.assignTask.initiate({ taskId: task.id, userId: previous.id })).unwrap())
      .rejects.toBe('Assigned user write failed.')
  } finally {
    usersTable.hook('updating').unsubscribe(failUserWrite)
  }

  const stateAfterFailure = store.getState()
  expect(selectTaskById(stateAfterFailure, task.id)).toEqual(savedTask)
  expect([selectUserById(stateAfterFailure, previous.id), selectUserById(stateAfterFailure, next.id)]).toEqual(savedUsers)
  expect(await taskTable.get(task.id)).toEqual(savedTask)
  expect(await usersTable.bulkGet([previous.id, next.id])).toEqual(savedUsers)
})

test('allocates consecutive IDs for concurrent creates and copies and advances past a deleted task', async () => {
  vi.stubEnv('VITE_DEMO_USER_TYPE', 'admin')
  const project = await createProject('Task IDs project')
  const original = await createTask(project.id, 'Original task')
  const lastNumber = Number(original.id.slice('TASK-'.length))
  const created = await Promise.all([
    createTask(project.id, 'Concurrent task'),
    store.dispatch(tasksApi.endpoints.copyTask.initiate(original.id)).unwrap(),
    createTask(project.id, 'Another concurrent task'),
  ])
  const allocatedNumbers = created.map(({ id }) => Number(id.slice('TASK-'.length))).sort((a, b) => a - b)
  expect(allocatedNumbers).toEqual([lastNumber + 1, lastNumber + 2, lastNumber + 3])

  const highestId = `TASK-${lastNumber + 3}`
  await store.dispatch(tasksApi.endpoints.deleteTask.initiate(highestId)).unwrap()
  db.close()
  await db.open()

  const next = await createTask(project.id, 'Task after reopening')
  expect(next.id).toBe(`TASK-${lastNumber + 4}`)
  expect(await taskNumbersTable.get('task')).toEqual({ id: 'task', lastNumber: lastNumber + 4 })
  expect(await taskTable.get(highestId)).toBeUndefined()
  expect(selectTaskById(store.getState(), next.id)).toEqual(await taskTable.get(next.id))
})

test('a board move and a concurrent detail edit both persist on the same task', async () => {
  const project = await createProject('Board project')
  const task = await createTask(project.id, 'Original task')
  const before = store.getState()
  expect(selectBoardColumns(before, project.id).find(({ id }) => id === 'todo')?.tasks).toEqual([task])

  await Promise.all([
    store.dispatch(tasksApi.endpoints.updateTaskStatus.initiate({ id: task.id, statusId: 'review' })).unwrap(),
    store.dispatch(tasksApi.endpoints.updateTask.initiate({
      id: task.id, changes: { title: 'Edited title', description: 'Edited description', tags: ['Frontend'] },
    })).unwrap(),
  ])

  const state = store.getState()
  const saved = selectTaskById(state, task.id)
  expect(saved).toMatchObject({
    id: task.id, projectId: project.id, createdAt: task.createdAt,
    statusId: 'review', title: 'Edited title', description: 'Edited description', tags: ['Frontend'],
  })
  const columns = selectBoardColumns(state, project.id)
  expect(columns.find(({ id }) => id === 'todo')?.tasks).toEqual([])
  expect(columns.find(({ id }) => id === 'review')?.tasks).toEqual([saved])
  expect(await taskTable.get(task.id)).toEqual(saved)
  expect(state.projects).toBe(before.projects)
  expect(state.teams).toBe(before.teams)
  expect(state.users).toBe(before.users)
})

test('a task belongs to one team at a time and can be unassigned', async () => {
  const project = await createProject('Team assignment project')
  const first = await store.dispatch(teamsApi.endpoints.createTeam.initiate({ name: 'First task team' })).unwrap()
  const second = await store.dispatch(teamsApi.endpoints.createTeam.initiate({ name: 'Second task team' })).unwrap()
  const task = await store.dispatch(tasksApi.endpoints.createTask.initiate({
    projectId: project.id, title: 'One team at a time', teamId: first.id,
  })).unwrap()
  expect(selectTeamById(store.getState(), first.id)?.assignedTasks).toEqual([task.id])

  await store.dispatch(tasksApi.endpoints.assignTaskToTeam.initiate({ taskId: task.id, teamId: second.id })).unwrap()

  const reassigned = store.getState()
  expect(selectTaskById(reassigned, task.id)?.teamId).toBe(second.id)
  expect(selectTeamById(reassigned, first.id)?.assignedTasks).toEqual([])
  expect(selectTeamById(reassigned, second.id)?.assignedTasks).toEqual([task.id])
  expect(await taskTable.get(task.id)).toEqual(selectTaskById(reassigned, task.id))
  expect(await teamsTable.bulkGet([first.id, second.id]))
    .toEqual([selectTeamById(reassigned, first.id), selectTeamById(reassigned, second.id)])

  await store.dispatch(tasksApi.endpoints.assignTaskToTeam.initiate({ taskId: task.id, teamId: null })).unwrap()

  expect(selectTaskById(store.getState(), task.id)?.teamId).toBeNull()
  expect(selectTeamById(store.getState(), second.id)?.assignedTasks).toEqual([])
  expect(await taskTable.get(task.id)).toMatchObject({ teamId: null })
  expect(await teamsTable.get(second.id)).toMatchObject({ assignedTasks: [] })
})

test('deleting a parent task detaches its child and clears the reverse assignments', async () => {
  vi.stubEnv('VITE_DEMO_USER_TYPE', 'admin')
  const project = await createProject('Deletion project')
  const user = await store.dispatch(usersApi.endpoints.createUser.initiate({ name: 'Task owner', type: 'user' })).unwrap()
  const team = await store.dispatch(teamsApi.endpoints.createTeam.initiate({ name: 'Task team' })).unwrap()
  const parent = await store.dispatch(tasksApi.endpoints.createTask.initiate({
    projectId: project.id, title: 'Parent', taskOwner: user.id, teamId: team.id,
  })).unwrap()
  const child = await createTask(project.id, 'Child')
  await store.dispatch(tasksApi.endpoints.updateTask.initiate({
    id: child.id, changes: { parentId: parent.id },
  })).unwrap()

  await store.dispatch(tasksApi.endpoints.deleteTask.initiate(parent.id)).unwrap()

  const state = store.getState()
  expect(selectTaskById(state, parent.id)).toBeUndefined()
  const savedChild = selectTaskById(state, child.id)
  expect(savedChild).toMatchObject({ id: child.id, projectId: project.id })
  expect(savedChild).not.toHaveProperty('parentId')
  expect(selectProjectById(state, project.id)?.assignedTasks).toEqual([child.id])
  expect(selectUserById(state, user.id)?.assignedTasks).toEqual([])
  expect(selectTeamById(state, team.id)?.assignedTasks).toEqual([])
  expect(await taskTable.get(parent.id)).toBeUndefined()
  expect(await taskTable.get(child.id)).toEqual(savedChild)
  expect(await projectsTable.get(project.id)).toEqual(selectProjectById(state, project.id))
  expect(await usersTable.get(user.id)).toEqual(selectUserById(state, user.id))
  expect(await teamsTable.get(team.id)).toEqual(selectTeamById(state, team.id))
})
