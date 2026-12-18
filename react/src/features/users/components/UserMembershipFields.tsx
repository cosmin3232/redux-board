import { useController, useWatch } from 'react-hook-form'
import { useFetchAllProjectsQuery } from '@/features/projects/state/projects.api'
import { selectAllProjects } from '@/features/projects/state/projects.selectors'
import { useFetchAllTeamsQuery } from '@/features/teams/state/teams.api'
import { selectAllTeams } from '@/features/teams/state/teams.selectors'
import { MembershipDropdown } from '@/shared/components/MembershipDropdown'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { useAppSelector } from '@/shared/hooks/redux'
import type { UserEditValues } from './userProfileSchema'

export function UserTeamsField() {
  const query = useFetchAllTeamsQuery()
  const teams = useAppSelector(selectAllTeams)
  const projects = useAppSelector(selectAllProjects)
  const projectIds = useWatch<UserEditValues, 'assignedProjects'>({ name: 'assignedProjects' })
  const inheritedIds = new Set(projects
    .filter(({ id }) => projectIds.includes(id))
    .flatMap(({ assignedTeams }) => assignedTeams))

  return (
    <div className="space-y-1">
      <UserMembershipDropdown name="directTeamIds" resource="teams" options={teams} ready={!!query.data} inheritedIds={inheritedIds} />
      {!query.data && <QueryFeedback resource="teams" {...query} />}
    </div>
  )
}

export function UserProjectsField() {
  const query = useFetchAllProjectsQuery()
  const projects = useAppSelector(selectAllProjects)

  return (
    <div className="space-y-1">
      <UserMembershipDropdown name="assignedProjects" resource="projects" options={projects} ready={!!query.data} />
      {!query.data && <QueryFeedback resource="projects" {...query} />}
    </div>
  )
}

type MembershipField = 'directTeamIds' | 'assignedProjects'

function UserMembershipDropdown({ name, resource, options, ready, inheritedIds }: {
  name: MembershipField
  resource: 'teams' | 'projects'
  options: { id: string; name: string }[]
  ready: boolean
  inheritedIds?: ReadonlySet<string>
}) {
  const { field: { value, onChange, onBlur }, formState: { isSubmitting } } = useController<UserEditValues, MembershipField>({ name })
  const directTeams = name === 'directTeamIds'

  return (
    <MembershipDropdown
      resource={resource}
      label={directTeams ? 'Choose direct teams' : 'Choose projects'}
      menuLabel={directTeams ? 'Direct team assignments' : 'Project assignments'}
      options={options}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      disabled={!ready || isSubmitting}
      inheritedIds={inheritedIds}
    />
  )
}
