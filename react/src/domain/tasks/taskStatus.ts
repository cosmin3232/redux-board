import type { TaskStatus } from './task.types'

export const statusNames: Record<TaskStatus, string> = {
  todo: 'TO DO',
  progress: 'In progress',
  review: 'In review',
  done: 'Done',
}

export const taskStatuses = Object.keys(statusNames) as TaskStatus[]

export function isTaskStatus(value: string): value is TaskStatus {
  return Object.hasOwn(statusNames, value)
}
