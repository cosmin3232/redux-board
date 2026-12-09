import { createAction } from '@reduxjs/toolkit'
import type { BoardChanges } from '@/infrastructure/persistence/boardRecords'
import type { Task } from '@/domain/tasks/task.types'
import type { User } from '@/domain/users/user.types'
import type { Team } from '@/domain/teams/team.types'
import type { Project } from '@/domain/projects/project.types'

export const boardEntitiesChanged = createAction<BoardChanges>('board/entitiesChanged')

export const boardEntitiesLoaded = {
  tasks: createAction<Task[]>('board/tasksLoaded'),
  users: createAction<User[]>('board/usersLoaded'),
  projects: createAction<Project[]>('board/projectsLoaded'),
  teams: createAction<Team[]>('board/teamsLoaded'),
}
