import Dexie from 'dexie'
import { afterEach, expect, test } from 'vitest'
import { taskService } from '@/infrastructure/api/taskService'
import { db, historyTable, projectsTable, taskNumbersTable, taskTable, teamsTable, usersTable } from './database'

afterEach(async () => {
  await db.delete()
})

test('upgrading a legacy database preserves records, distinguishes membership sources, and initializes task IDs', async () => {
  const legacy = new Dexie(db.name)
  legacy.version(8).stores({
    tasks: 'id, projectId, statusId, taskOwner',
    projects: 'id',
    teams: 'id',
    users: 'id, team',
    workspaces: 'id',
    memberships: 'id, teamId, userId, &[teamId+userId]',
  })
  const userId = 'legacy-user'
  const projectId = 'legacy-project'
  const directTeamId = 'legacy-direct'
  const inheritedTeamId = 'legacy-inherited'
  const taskId = 'TASK-877'
  const task = { id: taskId, projectId, title: 'Imported task', createdAt: 1, updatedAt: 2 }

  try {
    await legacy.table('projects').add({ id: projectId, name: 'Imported project', assignedTeams: [inheritedTeamId] })
    await legacy.table('teams').bulkAdd([
      { id: directTeamId, name: 'Direct team', assignedProjects: [] },
      { id: inheritedTeamId, name: 'Inherited team', assignedProjects: [projectId] },
    ])
    await legacy.table('users').add({
      id: userId,
      name: 'Imported user',
      type: 'user',
      createdAt: 1,
      updatedAt: 2,
      assignedTeams: [directTeamId, inheritedTeamId],
      assignedProjects: [projectId],
    })
    await legacy.table('tasks').add({ ...task, assigneeIds: [userId], statusId: 'inProgress' })
  } finally {
    legacy.close()
  }

  await db.open()

  expect(db.verno).toBe(14)
  expect(await taskTable.get(taskId)).toMatchObject({
    ...task, statusId: 'progress', taskOwner: userId, tags: [],
  })
  const user = await usersTable.get(userId)
  expect(user).toMatchObject({
    directTeamIds: [directTeamId], assignedProjects: [projectId], assignedTasks: [taskId], email: '', imgSrc: '',
  })
  expect(user?.assignedTeams.toSorted()).toEqual([directTeamId, inheritedTeamId].toSorted())
  expect(await teamsTable.get(directTeamId)).toMatchObject({ assignedUsers: [userId], assignedProjects: [] })
  expect(await teamsTable.get(inheritedTeamId)).toMatchObject({
    assignedUsers: [userId], assignedProjects: [projectId],
  })
  expect(await taskNumbersTable.get('task')).toEqual({ id: 'task', lastNumber: 877 })
})

test('upgrading an existing v13 database adds history and keeps the saved project and next task number', async () => {
  const installed = new Dexie(db.name)
  installed.version(13).stores({
    tasks: 'id, projectId, statusId, taskOwner, teamId',
    projects: 'id',
    teams: 'id',
    users: 'id',
    taskNumbers: 'id',
    workspaces: 'id',
    memberships: 'id, teamId, userId, &[teamId+userId]',
  })
  const project = {
    id: 'saved-project',
    name: 'Saved project',
    createdAt: 1,
    updatedAt: 2,
    assignedTasks: [],
    assignedUsers: [],
    assignedTeams: [],
  }
  try {
    await installed.table('projects').add(project)
    // Higher IDs may have belonged to tasks the user already removed.
    await installed.table('taskNumbers').add({ id: 'task', lastNumber: 1300 })
  } finally {
    installed.close()
  }

  await db.open()

  expect(db.verno).toBe(14)
  expect(await historyTable.count()).toBe(0)
  expect(await projectsTable.toArray()).toEqual([project])
  expect(await taskTable.count()).toBe(0)
  const { data: task } = await taskService.createTask({ projectId: project.id, title: 'Next task' })
  expect(task.id).toBe('TASK-1301')
  expect(await taskNumbersTable.get('task')).toEqual({ id: 'task', lastNumber: 1301 })
})
