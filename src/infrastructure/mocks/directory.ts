import type { Project } from '@/domain/projects/project.types'
import type { Team } from '@/domain/teams/team.types'
import type { User } from '@/domain/users/user.types'
import { mockUsers } from './users'
import { tasks } from './tasks'
import { projectProfiles } from './projects'

export const projects: Project[] = projectProfiles.map((project) => ({
  ...project,
  createdAt: Date.UTC(2026, 10, 1, 9), updatedAt: Date.UTC(2026, 10, 1, 9),
  assignedTasks: tasks.filter((task) => task.projectId === project.id).map((task) => task.id),
  assignedUsers: mockUsers.map((user) => user.id),
  assignedTeams: ['team-1'],
}))
export const teams: Team[] = [{
  id: 'team-1', name: 'Product team',
  assignedTasks: tasks.filter((task) => task.teamId === 'team-1').map((task) => task.id), assignedUsers: mockUsers.map((user) => user.id),
  assignedProjects: projects.map((project) => project.id),
}]
export const users: User[] = mockUsers.map((user) => ({
  ...user,
  assignedTasks: tasks.filter((task) => task.taskOwner === user.id).map((task) => task.id),
  assignedProjects: projects.map((project) => project.id),
  assignedTeams: teams.map((team) => team.id),
}))
