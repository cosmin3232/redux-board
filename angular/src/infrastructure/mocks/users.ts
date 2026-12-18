import type { User } from '@/domain/users/user.types'

const profiles: Pick<User, 'id' | 'name' | 'title' | 'type'>[] = [
  { id: 'alex', name: 'Alex Lee', title: 'lead', type: 'admin' },
  { id: 'sam', name: 'Sam Chen', title: 'engineer', type: 'user' },
  { id: 'jo', name: 'Jo Ellis', title: 'product', type: 'user' },
  { id: 'mia', name: 'Mia Patel', title: 'qa', type: 'user' },
]
export const mockUsers: User[] = profiles.map((user) => ({
  ...user,
  email: `${user.id}@example.com`,
  imgSrc: '',
  directTeamIds: ['team-1'],
  createdAt: Date.UTC(2026, 10, 1, 9),
  updatedAt: Date.UTC(2026, 10, 1, 9),
  assignedTasks: [], assignedProjects: [], assignedTeams: [],
}))
