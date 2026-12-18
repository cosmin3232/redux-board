export type TaskId = string
export type Priority = 'low' | 'medium' | 'high'
export type TaskStatus = 'todo' | 'progress' | 'review' | 'done';

export interface Task {
  id: string
  projectId: string
  teamId: string | null
  parentId?: string
  childrenTasks?: Array<string>
  title: string
  description: string
  createdAt: number
  updatedAt: number
  statusId: TaskStatus
  priority: Priority
  taskOwner: string | null
  estimate: number | null
  dueDate: string | null
  label: string
  tags: string[]
}
