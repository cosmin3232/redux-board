import type { Task } from '@/domain/tasks/task.types'
import type { Project } from './project.types'

export interface AssignTasksToProjectInput {
  projectId: string
  taskIds: string[]
}

export interface UnassignTasksFromProjectInput extends AssignTasksToProjectInput {
  destinationProjectId: string
}

export interface ProjectTaskAssignmentResult {
  tasks: Task[]
  projects: Project[]
}
