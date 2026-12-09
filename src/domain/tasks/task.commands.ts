import type { Task, TaskId } from './task.types'

export type CreateTaskInput = Pick<Task, 'projectId' | 'title'> &
  Partial<Pick<Task, 'description' | 'priority' | 'label' | 'taskOwner' | 'statusId' | 'teamId' | 'tags'>>

export interface AssignTaskToTeamInput {
  taskId: TaskId
  teamId: string | null
}

export type TaskCommand =
  | { type: 'task/create'; payload: CreateTaskInput }
  | { type: 'task/remove'; payload: { id: TaskId } }
