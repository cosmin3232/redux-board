import { createSelector } from '@reduxjs/toolkit'
import { statusNames, taskStatuses } from '@/domain/tasks/taskStatus'
import type { TaskId } from '@/domain/tasks/task.types'
import type { RootState } from '@/app/store'
import { tasksAdapter } from './tasks.adapter'

export const {
  selectAll: selectAllTasks,
  selectById: selectTaskById,
  selectIds: selectTaskIds,
  selectTotal: selectTaskCount,
} = tasksAdapter.getSelectors<RootState>((state) => state.tasks)

export const selectTasksForProject = createSelector(
  [selectAllTasks, (_state: RootState, projectId: string) => projectId],
  (tasks, projectId) => tasks.filter((task) => task.projectId === projectId),
)

export const selectBoardColumns = createSelector([selectTasksForProject], (tasks) =>
  taskStatuses.map((id) => ({
    id,
    status: statusNames[id],
    tasks: tasks.filter((task) => task.statusId === id),
  })),
)

export const selectStatusCounts = createSelector([selectBoardColumns], (columns) =>
  columns.map(({ id, status, tasks }) => ({ id, label: status, value: tasks.length })),
)

export const selectTasksByTeam = createSelector(
  [selectAllTasks, (_state: RootState, teamId: string) => teamId],
  (tasks, teamId) => tasks.filter((task) => task.teamId === teamId),
)

export const selectSubtasks = createSelector(
  [selectAllTasks, (_state: RootState, parentId: TaskId) => parentId],
  (tasks, parentId) => tasks.filter((task) => task.parentId === parentId && task.id !== parentId),
)

