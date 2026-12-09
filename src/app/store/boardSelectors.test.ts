import { expect, test } from 'vitest'
import type { Project } from '@/domain/projects/project.types'
import type { Task } from '@/domain/tasks/task.types'
import type { Team } from '@/domain/teams/team.types'
import type { User } from '@/domain/users/user.types'
import { selectProjectsByTeam, selectProjectsByUser } from '@/features/projects/state/projects.selectors'
import { selectBoardColumns, selectStatusCounts, selectTasksByTeam } from '@/features/tasks/state/tasks.selectors'
import { selectTeamsByProject, selectTeamsByUser } from '@/features/teams/state/teams.selectors'
import { selectTasksAssignedToUser, selectUsersByProject, selectUsersByTeam } from '@/features/users/state/users.selectors'
import { boardEntitiesLoaded } from './boardEntitiesChanged'
import { createAppStore } from './index'

const task: Task = {
  id: 'todo', projectId: 'project', title: 'To-do task', statusId: 'todo',
  createdAt: 1, updatedAt: 1, teamId: null, taskOwner: null,
  priority: 'medium', description: '', tags: [], label: '', estimate: null, dueDate: null,
}

test('board columns and analytics counts use only the selected project and keep empty statuses', () => {
  const store = createAppStore()
  const inReview: Task = { ...task, id: 'review', title: 'Task in review', statusId: 'review' }
  const done: Task = { ...task, id: 'done', title: 'Completed task', statusId: 'done' }
  const other: Task = { ...done, id: 'other', projectId: 'other-project' }
  store.dispatch(boardEntitiesLoaded.tasks([task, inReview, done, other]))

  const state = store.getState()
  expect(selectBoardColumns(state, task.projectId).map(({ id, tasks }) => [id, tasks.map((item) => item.id)]))
    .toEqual([['todo', [task.id]], ['progress', []], ['review', [inReview.id]], ['done', [done.id]]])
  expect(selectStatusCounts(state, task.projectId)).toEqual([
    { id: 'todo', label: 'TO DO', value: 1 },
    { id: 'progress', label: 'In progress', value: 0 },
    { id: 'review', label: 'In review', value: 1 },
    { id: 'done', label: 'Done', value: 1 },
  ])
})

test('relationship selectors use entity IDs to return related users, teams, projects, and tasks', () => {
  const store = createAppStore()
  const team: Team = {
    id: 'team', name: 'Team', assignedTasks: [task.id], assignedUsers: ['user'], assignedProjects: [task.projectId],
  }
  const project: Project = {
    id: task.projectId, name: 'Project', createdAt: 1, updatedAt: 1,
    assignedTasks: [task.id], assignedUsers: ['user'], assignedTeams: [team.id],
  }
  const user: User = {
    id: 'user', name: 'User', email: '', imgSrc: '', type: 'user', createdAt: 1, updatedAt: 1,
    directTeamIds: [], assignedTasks: [task.id], assignedProjects: [project.id], assignedTeams: [team.id],
  }
  const assignedTask = { ...task, taskOwner: user.id, teamId: team.id }
  store.dispatch(boardEntitiesLoaded.tasks([assignedTask, { ...task, id: 'unassigned-task' }]))
  store.dispatch(boardEntitiesLoaded.teams([
    team, { ...team, id: 'other-team', assignedTasks: [], assignedUsers: [], assignedProjects: [] },
  ]))
  store.dispatch(boardEntitiesLoaded.projects([
    project, { ...project, id: 'other-project', assignedTasks: [], assignedUsers: [], assignedTeams: [] },
  ]))
  store.dispatch(boardEntitiesLoaded.users([
    user, { ...user, id: 'other-user', assignedTasks: [], assignedProjects: [], assignedTeams: [] },
  ]))

  const state = store.getState()
  expect(selectUsersByProject(state, project.id)).toEqual([user])
  expect(selectUsersByTeam(state, team.id)).toEqual([user])
  expect(selectTeamsByProject(state, project.id)).toEqual([team])
  expect(selectTeamsByUser(state, user.id)).toEqual([team])
  expect(selectProjectsByTeam(state, team.id)).toEqual([project])
  expect(selectProjectsByUser(state, user.id)).toEqual([project])
  expect(selectTasksByTeam(state, team.id)).toEqual([assignedTask])
  expect(selectTasksAssignedToUser(state, user.id)).toEqual([assignedTask])
})
