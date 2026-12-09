import { NameDescriptionCreateDialog } from '@/shared/components/NameDescriptionCreateDialog'
import { useCreateTeamMutation } from '../state/teams.api'

export function CreateTeamDialog() {
  const [createTeam] = useCreateTeamMutation()
  return <NameDescriptionCreateDialog area="Team" onSubmit={(values) => createTeam(values).unwrap()} />
}
