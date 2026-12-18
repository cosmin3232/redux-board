import type { MembershipChanges } from '../membershipChanges'
import type { Team } from './team.types'

export type CreateTeamInput = Pick<Team, 'name' | 'description'>
export type TeamChanges = Partial<CreateTeamInput> & { directUserIds?: MembershipChanges }

export type TeamCommand =
  | { type: 'team/create'; payload: CreateTeamInput }
  | { type: 'team/remove'; payload: { id: string } }
  | { type: 'team/change'; payload: TeamChanges }
