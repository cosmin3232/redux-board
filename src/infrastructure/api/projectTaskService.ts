import { indexTasks } from '@/infrastructure/persistence/relationships'
import { requireRecord, writeBoard } from '@/infrastructure/persistence/writeBoard'
import type {
  AssignTasksToProjectInput, UnassignTasksFromProjectInput, ProjectTaskAssignmentResult,
} from '@/domain/projects/project-task.commands'

function moveTasks(taskIds: string[], destinationProjectId: string, sourceProjectId?: string) {
  return writeBoard<ProjectTaskAssignmentResult>('task.move-project', ({ tasks, projects }) => {
    const destination = requireRecord(projects, destinationProjectId, 'Destination project not found.')
    if (sourceProjectId !== undefined) {
      requireRecord(projects, sourceProjectId, 'Source project not found.')
      if (sourceProjectId === destinationProjectId) throw new Error('Choose a different destination project.')
    }
    const taskIdsToMove = new Set(taskIds)
    const requestedTasks = [...taskIdsToMove].map((id) => requireRecord(tasks, id, 'Task not found.'))
    if (sourceProjectId !== undefined && requestedTasks.some((task) => task.projectId !== sourceProjectId)) {
      throw new Error('Every task must belong to the source project.')
    }

    const childrenByParent = indexTasks(tasks.values(), (task) => task.parentId)
    // Set iteration visits added children so every descendant is included once.
    for (const id of taskIdsToMove) {
      for (const childId of childrenByParent.get(id) ?? []) taskIdsToMove.add(childId)
    }
    const movedTasks = [...taskIdsToMove].map((id) => requireRecord(tasks, id, 'Task not found.'))
    const now = Date.now()
    for (const task of movedTasks) {
      if (task.projectId === destinationProjectId) continue
      if (task.parentId !== undefined && !taskIdsToMove.has(task.parentId)) delete task.parentId
      const previous = projects.get(task.projectId)
      if (previous) previous.updatedAt = now
      destination.updatedAt = now
      task.projectId = destinationProjectId
      task.updatedAt = now
    }
    return { tasks: movedTasks, projects: [...projects.values()] }
  })
}

export const projectTaskService = {
  assignTasksToProject({ projectId, taskIds }: AssignTasksToProjectInput) {
    return moveTasks(taskIds, projectId)
  },
  unassignTasksFromProject({ projectId, taskIds, destinationProjectId }: UnassignTasksFromProjectInput) {
    return moveTasks(taskIds, destinationProjectId, projectId)
  },
}
