import type { MembershipChanges } from '../membershipChanges'
import type { User } from './user.types'

export type CreateUserInput = Pick<User, 'name' | 'type' | 'title' | 'description'> &
  Partial<Pick<User, 'email' | 'imgSrc' | 'directTeamIds'>>
export type UserChanges = Partial<Pick<User, 'name' | 'type' | 'description' | 'email' | 'imgSrc'>> & {
  title?: User['title'] | null
  directTeamIds?: MembershipChanges
  assignedProjects?: MembershipChanges
}
