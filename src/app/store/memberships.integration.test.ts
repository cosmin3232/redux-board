import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getMembershipChanges } from '@/domain/membershipChanges'
import { projectsApi } from '@/features/projects/state/projects.api'
import { selectProjectById } from '@/features/projects/state/projects.selectors'
import { tasksApi } from '@/features/tasks/state/tasks.api'
import { teamsApi } from '@/features/teams/state/teams.api'
import { selectTeamById } from '@/features/teams/state/teams.selectors'
import { usersApi } from '@/features/users/state/users.api'
import { selectUserById } from '@/features/users/state/users.selectors'
import { boardApi } from '@/infrastructure/api/boardApi'
import { db, projectsTable, teamsTable, usersTable } from '@/infrastructure/persistence/database'
import { createAppStore } from './index'

let store: ReturnType<typeof createAppStore>
const projects = projectsApi.endpoints
const teams = teamsApi.endpoints
const users = usersApi.endpoints

beforeEach(async () => {
  store = createAppStore()
  await db.open()
})

afterEach(async () => {
  vi.unstubAllEnvs()
  store.dispatch(boardApi.util.resetApiState())
  await db.delete()
})

function createProject(name: string) {
  return store.dispatch(projects.createProject.initiate({ name })).unwrap()
}

function createTeam(name: string) {
  return store.dispatch(teams.createTeam.initiate({ name })).unwrap()
}

function createUser(name: string, directTeamIds: string[] = []) {
  return store.dispatch(users.createUser.initiate({ name, type: 'user', directTeamIds })).unwrap()
}

test('adding a user to a project grants membership in every project team', async () => {
  const project = await createProject('Product')
  const engineering = await createTeam('Engineering')
  const design = await createTeam('Design')
  const user = await createUser('Project contributor')
  const teamIds = [engineering.id, design.id]
  await store.dispatch(projects.assignTeamsToProject.initiate({ projectId: project.id, teamIds })).unwrap()
  await store.dispatch(users.assignProjectsToUser.initiate({ userId: user.id, projectIds: [project.id] })).unwrap()

  const state = store.getState()
  const savedUser = selectUserById(state, user.id)
  const savedProject = selectProjectById(state, project.id)
  const savedTeams = teamIds.map((id) => selectTeamById(state, id))

  expect(savedUser?.assignedTeams.toSorted()).toEqual(teamIds.toSorted())
  expect(savedUser).toMatchObject({ assignedProjects: [project.id], directTeamIds: [] })
  expect(savedProject?.assignedUsers).toEqual([user.id])
  for (const team of savedTeams) {
    expect(team).toMatchObject({ assignedUsers: [user.id], assignedProjects: [project.id] })
  }
  expect(await usersTable.get(user.id)).toEqual(savedUser)
  expect(await projectsTable.get(project.id)).toEqual(savedProject)
  expect(await teamsTable.bulkGet(teamIds)).toEqual(savedTeams)
})

test('a shared team remains inherited until the user leaves both projects', async () => {
  const first = await createProject('First project')
  const second = await createProject('Second project')
  const shared = await createTeam('Shared team')
  const user = await createUser('Shared contributor')
  await store.dispatch(teams.assignProjectsToTeam.initiate({
    teamId: shared.id, projectIds: [first.id, second.id],
  })).unwrap()
  await store.dispatch(users.assignProjectsToUser.initiate({
    userId: user.id, projectIds: [first.id, second.id],
  })).unwrap()

  await store.dispatch(projects.unassignUsersFromProject.initiate({ projectId: first.id, userIds: [user.id] })).unwrap()
  const stateAfterFirstRemoval = store.getState()
  expect(selectUserById(stateAfterFirstRemoval, user.id)).toMatchObject({
    assignedProjects: [second.id],
    assignedTeams: [shared.id],
  })
  expect(selectProjectById(stateAfterFirstRemoval, first.id)?.assignedUsers).toEqual([])
  expect(selectTeamById(stateAfterFirstRemoval, shared.id)?.assignedUsers).toEqual([user.id])

  await store.dispatch(users.unassignProjectsFromUser.initiate({ userId: user.id, projectIds: [second.id] })).unwrap()
  expect(selectUserById(store.getState(), user.id)).toMatchObject({ assignedProjects: [], assignedTeams: [] })
  expect(selectTeamById(store.getState(), shared.id)?.assignedUsers).toEqual([])
})

test('leaving a project preserves direct team membership and removes inherited-only membership', async () => {
  const project = await createProject('Project with two teams')
  const direct = await createTeam('Direct team')
  const inherited = await createTeam('Inherited team')
  const user = await createUser('Direct contributor', [direct.id])
  await store.dispatch(projects.assignTeamsToProject.initiate({
    projectId: project.id, teamIds: [direct.id, inherited.id],
  })).unwrap()
  await store.dispatch(projects.assignUsersToProject.initiate({ projectId: project.id, userIds: [user.id] })).unwrap()
  expect(selectUserById(store.getState(), user.id)?.assignedTeams.toSorted())
    .toEqual([direct.id, inherited.id].toSorted())

  await store.dispatch(projects.unassignUsersFromProject.initiate({ projectId: project.id, userIds: [user.id] })).unwrap()

  const state = store.getState()
  expect(selectUserById(state, user.id)).toMatchObject({
    directTeamIds: [direct.id],
    assignedTeams: [direct.id],
    assignedProjects: [],
  })
  expect(selectTeamById(state, direct.id)?.assignedUsers).toEqual([user.id])
  expect(selectTeamById(state, inherited.id)?.assignedUsers).toEqual([])
})

test('a stale user edit preserves intervening membership changes', async () => {
  const removedElsewhere = await createTeam('Removed elsewhere')
  const addedElsewhere = await createTeam('Added elsewhere')
  const removedInForm = await createTeam('Removed in form')
  const addedInForm = await createTeam('Added in form')
  const user = await createUser('User being edited', [removedElsewhere.id, removedInForm.id])
  const changes = getMembershipChanges(user.directTeamIds, [removedElsewhere.id, addedInForm.id])
  await store.dispatch(users.unassignTeamsFromUser.initiate({
    userId: user.id, teamIds: [removedElsewhere.id],
  })).unwrap()
  await store.dispatch(users.assignTeamsToUser.initiate({
    userId: user.id, teamIds: [addedElsewhere.id],
  })).unwrap()

  await store.dispatch(users.updateUser.initiate({ id: user.id, changes: { directTeamIds: changes } })).unwrap()

  const savedUser = selectUserById(store.getState(), user.id)
  const expected = [addedInForm.id, addedElsewhere.id].toSorted()
  expect(savedUser?.directTeamIds.toSorted()).toEqual(expected)
  expect(savedUser?.assignedTeams.toSorted()).toEqual(expected)
  expect(await usersTable.get(user.id)).toEqual(savedUser)
})

test('projects with tasks and teams with members can only be deleted once cleared', async () => {
  vi.stubEnv('VITE_DEMO_USER_TYPE', 'admin')
  const project = await createProject('Project to delete')
  const team = await createTeam('Team to delete')
  const member = await createUser('Team member', [team.id])
  const task = await store.dispatch(tasksApi.endpoints.createTask.initiate({
    projectId: project.id, title: 'Task blocking deletion',
  })).unwrap()

  await expect(store.dispatch(projects.deleteProject.initiate(project.id)).unwrap())
    .rejects.toBe("Move or delete this project's tasks before deleting it.")
  await expect(store.dispatch(teams.deleteTeam.initiate(team.id)).unwrap())
    .rejects.toBe("Move this team's members before deleting it.")
  expect(await projectsTable.get(project.id)).toEqual(selectProjectById(store.getState(), project.id))
  expect(await teamsTable.get(team.id)).toEqual(selectTeamById(store.getState(), team.id))
  expect(selectProjectById(store.getState(), project.id)?.assignedTasks).toEqual([task.id])
  expect(selectTeamById(store.getState(), team.id)?.assignedUsers).toEqual([member.id])

  await store.dispatch(tasksApi.endpoints.deleteTask.initiate(task.id)).unwrap()
  await store.dispatch(users.unassignTeamsFromUser.initiate({ userId: member.id, teamIds: [team.id] })).unwrap()
  await store.dispatch(projects.deleteProject.initiate(project.id)).unwrap()
  await store.dispatch(teams.deleteTeam.initiate(team.id)).unwrap()

  expect(selectProjectById(store.getState(), project.id)).toBeUndefined()
  expect(selectTeamById(store.getState(), team.id)).toBeUndefined()
  expect(await projectsTable.get(project.id)).toBeUndefined()
  expect(await teamsTable.get(team.id)).toBeUndefined()
})
