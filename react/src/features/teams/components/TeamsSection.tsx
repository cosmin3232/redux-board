import { UsersRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import type { Team } from '@/domain/teams/team.types'
import { selectProjectsByTeam } from '@/features/projects/state/projects.selectors'
import { MemberAvatars } from '@/features/users/components/MemberAvatars'
import { useFetchAllUsersQuery } from '@/features/users/state/users.api'
import { selectUsersByTeam } from '@/features/users/state/users.selectors'
import { useAppSelector } from '@/shared/hooks/redux'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { EditDirectoryEntryDialog } from '@/shared/components/EditDirectoryEntryDialog'
import { Badge } from '@/shared/components/ui/badge'
import { CreateTeamDialog } from './CreateTeamDialog'
import { useDeleteTeamMutation, useFetchAllTeamsQuery, useUpdateTeamMutation } from '../state/teams.api'
import { selectAllTeams } from '../state/teams.selectors'

export function TeamsSection({ projectsReady }: { projectsReady: boolean }) {
  const isAdmin = isCurrentUserAdmin()
  const teamsQuery = useFetchAllTeamsQuery()
  const teams = useAppSelector(selectAllTeams)
  const usersQuery = useFetchAllUsersQuery(undefined, { skip: !teamsQuery.data || teams.length === 0 })
  const [updateTeam] = useUpdateTeamMutation()
  const [deleteTeam] = useDeleteTeamMutation()

  return (
    <section aria-labelledby="project-teams-heading" className="space-y-3">
      <header className="flex items-center justify-between gap-3">
        <h2 id="project-teams-heading" className="text-xl font-semibold tracking-tight">Teams</h2>
        <CreateTeamDialog />
      </header>
      <QueryFeedback resource="teams" {...teamsQuery} />
      <QueryFeedback resource="users" {...usersQuery} />
      {teamsQuery.data && (teams.length === 0 ? (
        <p className="text-sm text-muted-foreground">No teams yet.</p>
      ) : (
        <ul aria-label="Teams" className="divide-y rounded-xl border bg-card text-card-foreground">
          {teams.map((team) => (
            <TeamRow
              key={team.id}
              team={team}
              projectsReady={projectsReady}
              usersReady={!!usersQuery.data}
              editAction={(
                <EditDirectoryEntryDialog
                  area="team"
                  entry={team}
                  onSave={({ name, description, users }) => updateTeam({
                    id: team.id,
                    changes: { name, description, directUserIds: users },
                  }).unwrap()}
                  onDelete={isAdmin ? () => deleteTeam(team.id).unwrap() : undefined}
                />
              )}
            />
          ))}
        </ul>
      ))}
    </section>
  )
}

function TeamRow({ team, projectsReady, usersReady, editAction }: {
  team: Team
  projectsReady: boolean
  usersReady: boolean
  editAction: ReactNode
}) {
  const projects = useAppSelector((state) => selectProjectsByTeam(state, team.id))
  const users = useAppSelector((state) => selectUsersByTeam(state, team.id))

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-2 px-4 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto_auto]">
      <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-subtle text-primary">
          <UsersRound className="size-5" aria-hidden="true" />
        </span>
        <h3 title={team.name} className="truncate text-sm font-medium">{team.name}</h3>
      </div>
      <div className="col-span-3 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
        {projectsReady && (projects.length ? (
          <ul aria-label="Assigned projects" className="flex flex-wrap gap-1.5">
            {projects.map(({ id, name }) => (
              <li key={id} className="min-w-0 max-w-full">
                <Badge variant="outline" className="max-w-full" render={<Link to={`/projects/${encodeURIComponent(id)}`} title={name} />}>
                  <span className="truncate">{name}</span>
                </Badge>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No projects</p>)}
      </div>
      <div className="col-start-2 row-start-1 lg:col-start-3">
        {usersReady && (users.length
          ? <MemberAvatars users={users} label={`${team.name} members`} />
          : <p className="text-sm text-muted-foreground">No members</p>)}
      </div>
      <div className="col-start-3 row-start-1 lg:col-start-4">{editAction}</div>
    </li>
  )
}
