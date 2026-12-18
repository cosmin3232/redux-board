import { Injectable } from '@angular/core'
import { Action, Selector, State, type StateContext } from '@ngxs/store'
import { liveQuery } from 'dexie'
import type { Project } from '@/domain/projects/project.types'
import type { Team } from '@/domain/teams/team.types'
import type { Task, TaskStatus } from '@/domain/tasks/task.types'
import type { User } from '@/domain/users/user.types'
import type { HistoryEntry } from '@/domain/history/history.types'
import type { ProjectChanges } from '@/domain/projects/project.commands'
import type { TeamChanges } from '@/domain/teams/team.commands'
import type { CreateUserInput, UserChanges } from '@/domain/users/user.commands'
import type { CreateTaskInput } from '@/domain/tasks/task.commands'
import { projectsService } from '@/infrastructure/api/projectsService'
import { teamsService } from '@/infrastructure/api/teamsService'
import { usersService } from '@/infrastructure/api/usersService'
import { taskService, type TaskChanges } from '@/infrastructure/api/taskService'
import { projectTaskService } from '@/infrastructure/api/projectTaskService'
import { historyService } from '@/infrastructure/api/historyService'
import { db, projectsTable, teamsTable, usersTable, taskTable, historyTable, boardWriteTables } from '@/infrastructure/persistence/database'
import { isCurrentUserAdmin } from './session/currentUser'

export interface Board {
  projects: Project[]
  teams: Team[]
  tasks: Task[]
  users: User[]
  history: HistoryEntry[]
}

export function watchBoard() {
  return liveQuery(() => db.transaction('r', [...boardWriteTables, historyTable], async () => ({
    projects: await projectsTable.toArray(),
    teams: await teamsTable.toArray(),
    tasks: await taskTable.toArray(),
    users: await usersTable.toArray(),
    history: isCurrentUserAdmin() ? await historyService.get() : [],
  })))
}

export class BoardLoaded {
  static readonly type = '[Board] Loaded'
  constructor(readonly board: Board) {}
}
export class SaveProject {
  static readonly type = '[Projects] Save'
  constructor(readonly id: string | undefined, readonly changes: ProjectChanges & { name: string }) {}
}
export class SaveTeam {
  static readonly type = '[Teams] Save'
  constructor(readonly id: string | undefined, readonly changes: TeamChanges & { name: string }) {}
}
export class AddUser {
  static readonly type = '[Users] Add'
  constructor(readonly profile: CreateUserInput, readonly projects: string[]) {}
}
export class EditUser {
  static readonly type = '[Users] Edit'
  constructor(readonly id: string, readonly changes: UserChanges) {}
}
export class AddTask {
  static readonly type = '[Tasks] Add'
  constructor(readonly input: CreateTaskInput) {}
}
export class EditTask {
  static readonly type = '[Tasks] Edit'
  constructor(readonly id: string, readonly changes: TaskChanges, readonly teamId?: string | null) {}
}
export class SetStatus {
  static readonly type = '[Tasks] Set status'
  constructor(readonly id: string, readonly status: TaskStatus) {}
}
export class MoveTask {
  static readonly type = '[Tasks] Move to project'
  constructor(readonly task: Task, readonly destination: string) {}
}
export class CopyTask {
  static readonly type = '[Tasks] Copy'
  constructor(readonly id: string) {}
}
export class DeleteRecord {
  static readonly type = '[Board] Delete'
  constructor(readonly kind: 'project' | 'team' | 'task' | 'user', readonly id: string) {}
}

function atomic<T>(write: () => Promise<T>) {
  return db.transaction('rw', [...boardWriteTables, historyTable], write)
}

@State<Board>({ name: 'board', defaults: { projects: [], teams: [], users: [], tasks: [], history: [] } })
@Injectable()
export class BoardState {
  @Selector() static data(state: Board) { return state }
  @Action(BoardLoaded) load(ctx: StateContext<Board>, { board }: BoardLoaded) { ctx.setState(board) }

  @Action(SaveProject) project(_: StateContext<Board>, { id, changes }: SaveProject) {
    return atomic(async () => {
      if (id) return projectsService.updateProject(id, changes)
      const created = await projectsService.createProject(changes)
      if (changes.assignedUsers || changes.assignedTeams) return projectsService.updateProject(created.data.id, changes)
      return created
    })
  }
  @Action(SaveTeam) team(_: StateContext<Board>, { id, changes }: SaveTeam) {
    return atomic(async () => {
      if (id) return teamsService.updateTeam(id, changes)
      const created = await teamsService.createTeam(changes)
      if (changes.directUserIds) return teamsService.updateTeam(created.data.id, changes)
      return created
    })
  }
  @Action(AddUser) addUser(_: StateContext<Board>, { profile, projects }: AddUser) {
    return atomic(async () => {
      const created = await usersService.createUser(profile)
      if (projects.length) return usersService.updateUser(created.data.id, { assignedProjects: { addedIds: projects, removedIds: [] } })
      return created
    })
  }
  @Action(EditUser) editUser(_: StateContext<Board>, { id, changes }: EditUser) { return usersService.updateUser(id, changes) }
  @Action(AddTask) add(_: StateContext<Board>, { input }: AddTask) { return taskService.createTask(input) }
  @Action(EditTask) edit(_: StateContext<Board>, { id, changes, teamId }: EditTask) {
    return atomic(async () => {
      await taskService.updateTask(id, changes)
      if (teamId !== undefined) await taskService.assignTaskToTeam(id, teamId)
    })
  }
  @Action(SetStatus) status(_: StateContext<Board>, { id, status }: SetStatus) { return taskService.updateTaskStatus(id, status) }
  @Action(CopyTask) copy(_: StateContext<Board>, { id }: CopyTask) { return taskService.copyTask(id) }
  @Action(MoveTask) move(_: StateContext<Board>, { task, destination }: MoveTask) {
    return projectTaskService.unassignTasksFromProject({ projectId: task.projectId, taskIds: [task.id], destinationProjectId: destination })
  }
  @Action(DeleteRecord) remove(_: StateContext<Board>, { id, kind }: DeleteRecord) {
    const remove = { project: projectsService.deleteProject, team: teamsService.deleteTeam, user: usersService.deleteUser, task: taskService.deleteTask }
    return remove[kind](id)
  }
}
