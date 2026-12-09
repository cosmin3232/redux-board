import type { Task, TaskId } from './task.types'

export type TaskEvent =
  | { type: 'task/created'; payload: Task }
  | { type: 'task/removed'; payload: { id: TaskId } }
