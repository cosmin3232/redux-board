import type { Transaction } from 'dexie'
import type { Task } from '@/domain/tasks/task.types'
import { persistBoard, readBoard, type BoardRecords } from './boardRecords'

export function indexTasks(tasks: Iterable<Task>, keyOf: (task: Task) => string | null | undefined) {
  const index = new Map<string, string[]>()
  for (const task of tasks) {
    const key = keyOf(task)
    if (key == null) continue
    const ids = index.get(key)
    if (ids) ids.push(task.id)
    else index.set(key, [task.id])
  }
  return index
}

export function reconcileRelationships(board: BoardRecords) {
  const users = [...board.users.values()]
  const projects = [...board.projects.values()]
  const teams = [...board.teams.values()]
  const tasks = [...board.tasks.values()]
  for (const task of tasks) {
    if (!task.teamId || !board.teams.has(task.teamId)) task.teamId = null
    if (task.taskOwner !== null && !board.users.has(task.taskOwner)) task.taskOwner = null
    if (task.parentId && !board.tasks.has(task.parentId)) delete task.parentId
  }
  const childrenByParent = indexTasks(tasks, (task) => task.parentId)
  const tasksByProject = indexTasks(tasks, (task) => task.projectId)
  const tasksByUser = indexTasks(tasks, (task) => task.taskOwner)
  const tasksByTeam = indexTasks(tasks, (task) => task.teamId)
  for (const task of tasks) {
    task.childrenTasks = childrenByParent.get(task.id) ?? []
  }
  for (const project of projects) {
    project.assignedTasks = tasksByProject.get(project.id) ?? []
    project.assignedUsers = users.filter((user) =>
      user.assignedProjects.includes(project.id),
    ).map((user) => user.id)
    project.assignedTeams = teams.filter((team) =>
      project.assignedTeams.includes(team.id) ||
      team.assignedProjects.includes(project.id),
    ).map((team) => team.id)
  }
  for (const user of users) {
    user.assignedTasks = tasksByUser.get(user.id) ?? []
    user.assignedProjects = projects.filter((project) => project.assignedUsers.includes(user.id)).map((project) => project.id)
    const projectTeams = projects
      .filter((project) => user.assignedProjects.includes(project.id))
      .flatMap((project) => project.assignedTeams)
    user.directTeamIds = (user.directTeamIds ?? []).filter((id) => board.teams.has(id))
    user.assignedTeams = teams.filter((team) =>
      user.directTeamIds.includes(team.id) || projectTeams.includes(team.id),
    ).map((team) => team.id)
  }
  for (const team of teams) {
    team.assignedUsers = users.filter((user) => user.assignedTeams.includes(team.id)).map((user) => user.id)
    team.assignedTasks = tasksByTeam.get(team.id) ?? []
    team.assignedProjects = projects.filter((project) => project.assignedTeams.includes(team.id)).map((project) => project.id)
  }
}

// Seed and migration steps use the same relationship rules as ordinary writes.
export async function refreshRelationships(tx: Transaction) {
  const before = await readBoard(tx)
  const board = structuredClone(before)
  reconcileRelationships(board)
  await persistBoard(tx, before, board)
}
