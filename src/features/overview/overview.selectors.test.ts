import { expect, test } from 'vitest'
import { createAppStore } from '@/app/store'
import { boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import type { Project } from '@/domain/projects/project.types'
import type { Task } from '@/domain/tasks/task.types'
import { selectOverviewStats } from './overview.selectors'

test('includes older projects in summary and progress when their tasks were created in the selected range', () => {
  const store = createAppStore()
  const start = Date.UTC(2026, 11, 6)
  const end = Date.UTC(2026, 11, 7)
  const olderProject: Project = {
    id: 'older-project', name: 'Older project', createdAt: start - 1, updatedAt: start - 1,
    assignedTasks: [], assignedUsers: [], assignedTeams: [],
  }
  const emptyProject = { ...olderProject, id: 'empty-project', name: 'New project', createdAt: start, updatedAt: start }
  const completed: Task = {
    id: 'completed', projectId: olderProject.id, title: 'Completed in range', statusId: 'done',
    createdAt: start, updatedAt: start, teamId: null, taskOwner: null,
    priority: 'medium', description: '', tags: [], label: '', estimate: null, dueDate: null,
  }

  store.dispatch(boardEntitiesLoaded.projects([olderProject, emptyProject]))
  store.dispatch(boardEntitiesLoaded.tasks([
    completed,
    { ...completed, id: 'in-progress', title: 'In progress in range', statusId: 'progress', createdAt: end - 1 },
    { ...completed, id: 'old-task', title: 'Created before the range', createdAt: start - 1 },
    { ...completed, id: 'later-task', title: 'Created after the range', createdAt: end },
  ]))

  expect(selectOverviewStats(store.getState(), { start, end })).toEqual({
    projectCount: 1,
    taskCount: 2,
    inProgress: 1,
    completed: 1,
    topProjects: [{ id: olderProject.id, name: olderProject.name, total: 2, completed: 1 }],
  })
})
