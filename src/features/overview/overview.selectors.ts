import { createSelector } from '@reduxjs/toolkit'
import { selectAllProjects } from '@/features/projects/state/projects.selectors'
import { selectAllTasks } from '@/features/tasks/state/tasks.selectors'
import type { RootState } from '@/app/store'
import type { OverviewDateRange } from './overviewDateRange'

export const selectOverviewStats = createSelector(
  [selectAllProjects, selectAllTasks, (_state: RootState, range: OverviewDateRange) => range],
  (projects, tasks, { start, end }) => {
    const isInRange = (createdAt: number) => createdAt >= start && createdAt < end
    const counts = new Map<string, { total: number; completed: number }>()
    let taskCount = 0
    let inProgress = 0
    let completed = 0

    for (const task of tasks) {
      if (!isInRange(task.createdAt)) continue
      taskCount += 1
      if (task.statusId === 'progress') inProgress += 1
      const count = counts.get(task.projectId) ?? { total: 0, completed: 0 }
      count.total += 1
      if (task.statusId === 'done') {
        count.completed += 1
        completed += 1
      }
      counts.set(task.projectId, count)
    }

    const matchingProjects = projects.flatMap(({ id, name }) => {
      const progress = counts.get(id)
      return progress ? [{ id, name, ...progress }] : []
    })
    const topProjects = matchingProjects
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
      .slice(0, 4)

    return { projectCount: matchingProjects.length, taskCount, inProgress, completed, topProjects }
  },
)

export type ProjectProgress = ReturnType<typeof selectOverviewStats>['topProjects'][number]
