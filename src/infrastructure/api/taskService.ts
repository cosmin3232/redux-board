import { requireAdmin } from '@/app/session/currentUser'
import type { Task, TaskId, TaskStatus } from '@/domain/tasks/task.types'
import type { CreateTaskInput } from '@/domain/tasks/task.commands'
import { isValidTaskTitle } from '@/domain/tasks/task.rules'
import { isTaskStatus } from '@/domain/tasks/taskStatus'
import { isCardType } from '@/domain/tasks/cardTypes'
import { taskNumbersTable, taskTable } from '@/infrastructure/persistence/database'
import { requireRecord, writeBoard, writeBoardTransaction } from '@/infrastructure/persistence/writeBoard'

export type TaskChanges = Partial<Omit<Task, 'id' | 'updatedAt' | 'teamId' | 'projectId' | 'childrenTasks'>>
type TaskFieldChanges = Omit<TaskChanges, 'taskOwner' | 'parentId'>

function validateParent(tasks: Map<TaskId, Task>, taskId: TaskId, parentId?: TaskId) {
  const visited = new Set([taskId])
  let current = parentId
  while (current !== undefined) {
    if (visited.has(current)) throw new Error('Task hierarchy cannot contain a cycle.')
    visited.add(current)
    current = requireRecord(tasks, current, 'Parent task not found.').parentId
  }
}

function copyTags(tags: string[]) {
  if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === 'string')) {
    throw new Error('Tags must be an array of strings.')
  }
  return [...tags]
}

async function nextTaskId(): Promise<TaskId> {
  const counter = await taskNumbersTable.get('task')
  if (!counter) throw new Error('Task number counter is missing.')
  const lastNumber = counter.lastNumber + 1
  if (!Number.isSafeInteger(lastNumber)) throw new Error('No more task numbers are available.')
  await taskNumbersTable.put({ id: 'task', lastNumber })
  return `TASK-${lastNumber}`
}

function saveTaskFields(id: TaskId, fields: TaskFieldChanges, action: string) {
  return writeBoardTransaction([taskTable], action, async () => {
    const task = await taskTable.get(id)
    if (!task) throw new Error('Task not found.')

    const updatedTask = { ...task, ...fields, id, updatedAt: Date.now() }
    await taskTable.put(updatedTask)

    const unchanged = { upserts: [], removedIds: [] }
    return {
      data: updatedTask,
      changes: {
        tasks: { upserts: [updatedTask], removedIds: [] },
        users: unchanged,
        projects: unchanged,
        teams: unchanged,
      },
    }
  })
}

export const taskService = {
  async assignTaskToTeam(taskId: TaskId, teamId: string | null) {
    return writeBoard(teamId === null ? 'task.unassign-team' : 'task.assign-team', ({ tasks, teams }) => {
      const task = requireRecord(tasks, taskId, 'Task not found.')
      if (teamId !== null) requireRecord(teams, teamId, 'Team not found.')
      task.teamId = teamId
      task.updatedAt = Date.now()
      return { task, teams: [...teams.values()] }
    })
  },
  async assignTask(taskId: TaskId, userId: string | null) {
    return writeBoard(userId === null ? 'task.unassign-user' : 'task.assign-user', ({ tasks, users }) => {
      const task = requireRecord(tasks, taskId, 'Task not found.')
      if (userId !== null) requireRecord(users, userId, 'User not found.')
      task.taskOwner = userId
      task.updatedAt = Date.now()
      return { task, users: [...users.values()] }
    })
  },
  async createTask({
    projectId, title, description = '', priority = 'medium',
    label = '', taskOwner = null, statusId = 'todo', teamId = null, tags = [],
  }: CreateTaskInput) {
    if (!isValidTaskTitle(title)) throw new Error('Enter a title.')
    if (!isTaskStatus(statusId)) throw new Error('Unknown task status.')
    if (!['low', 'medium', 'high'].includes(priority)) throw new Error('Unknown priority.')
    if (label !== '' && !isCardType(label)) throw new Error('Unknown card type.')
    const taskTags = copyTags(tags)
    return writeBoard('task.add', async ({ tasks, projects, users, teams }) => {
      requireRecord(projects, projectId, 'Project not found.')
      if (taskOwner !== null) requireRecord(users, taskOwner, 'User not found.')
      if (teamId !== null) requireRecord(teams, teamId, 'Team not found.')
      const now = Date.now()
      const task: Task = {
        id: await nextTaskId(), projectId, title: title.trim(), description,
        createdAt: now, updatedAt: now, statusId, priority,
        taskOwner, teamId, label, tags: taskTags, estimate: null, dueDate: null,
      }
      tasks.set(task.id, task)
      return task
    })
  },


  async copyTask(id: TaskId) {
    return writeBoard('task.copy', async ({ tasks, projects }) => {
      const source = requireRecord(tasks, id, 'Task not found.')
      requireRecord(projects, source.projectId, 'Project not found.')
      const now = Date.now()
      const copy: Task = {
        ...source,
        id: await nextTaskId(),
        title: `${source.title} (copy)`,
        tags: [...source.tags],
        createdAt: now,
        updatedAt: now,
      }
      delete copy.parentId
      delete copy.childrenTasks
      tasks.set(copy.id, copy)
      return copy
    })
  },

  async deleteTask(id: TaskId) {
    requireAdmin()
    return writeBoard('task.delete', ({ tasks }) => {
      tasks.delete(id)
      return id
    })
  },

  async updateTaskStatus(id: TaskId, statusId: TaskStatus) {
    if (!isTaskStatus(statusId)) throw new Error('Unknown task status.')
    return saveTaskFields(id, { statusId }, 'task.move-status')
  },

  async updateTask(id: TaskId, changes: TaskChanges) {
    if ('teamId' in changes) throw new Error('Use assignTaskToTeam to change the team.')
    if ('projectId' in changes) throw new Error('Use assignTasksToProject to change the project.')
    if ('childrenTasks' in changes) throw new Error('Set parentId on the subtask to change the hierarchy.')
    if (changes.statusId !== undefined && !isTaskStatus(changes.statusId)) {
      throw new Error('Unknown task status.')
    }
    const { tags, createdAt, taskOwner, parentId, ...fields } = changes
    if (createdAt !== undefined && (typeof createdAt !== 'number' || !Number.isFinite(new Date(createdAt).getTime()))) {
      throw new Error('Invalid creation date.')
    }
    if (fields.priority !== undefined && !['low', 'medium', 'high'].includes(fields.priority)) {
      throw new Error('Unknown priority.')
    }
    if (fields.title !== undefined) {
      if (!isValidTaskTitle(fields.title)) throw new Error('Enter a title.')
      fields.title = fields.title.trim()
    }
    if (fields.label !== undefined && fields.label !== '' && !isCardType(fields.label)) throw new Error('Unknown card type.')
    const taskFields: TaskFieldChanges = Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== undefined),
    )
    if (createdAt !== undefined) taskFields.createdAt = createdAt
    if (tags !== undefined) taskFields.tags = copyTags(tags)

    const changesParent = Object.hasOwn(changes, 'parentId')
    if (!changesParent && taskOwner === undefined) return saveTaskFields(id, taskFields, 'task.update')

    return writeBoard('task.update', ({ tasks, users }) => {
      const task = requireRecord(tasks, id, 'Task not found.')
      if (taskOwner !== undefined && taskOwner !== null) requireRecord(users, taskOwner, 'User not found.')
      if (changesParent) {
        validateParent(tasks, id, parentId)
        if (parentId === undefined) delete task.parentId
        else task.parentId = parentId
      }
      Object.assign(task, taskFields, { id, updatedAt: Date.now() })
      if (taskOwner !== undefined) task.taskOwner = taskOwner
      return task
    })
  },
}
