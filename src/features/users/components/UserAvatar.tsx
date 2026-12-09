import { Popover } from '@base-ui/react/popover'
import { Link } from 'react-router'
import type { User } from '@/domain/users/user.types'
import { useFetchAllProjectsQuery } from '@/features/projects/state/projects.api'
import { selectProjectsByUser } from '@/features/projects/state/projects.selectors'
import { useFetchAllTeamsQuery } from '@/features/teams/state/teams.api'
import { selectTeamsByUser } from '@/features/teams/state/teams.selectors'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar'
import { buttonVariants } from '@/shared/components/ui/button'
import { useAppSelector } from '@/shared/hooks/redux'
import { cn } from '@/shared/utils/cn'
import { getInitials } from '@/shared/utils/getInitials'

export function UserAvatar({ user, size = 'default', className }: {
  user: User
  size?: 'sm' | 'default' | 'lg'
  className?: string
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`View profile for ${user.name}`}
        render={<Avatar size={size} className={cn('focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring', className)} render={<button type="button" />} />}
      >
        {user.imgSrc && <AvatarImage src={user.imgSrc} alt="" />}
        <AvatarFallback aria-hidden="true">{getInitials(user.name)}</AvatarFallback>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} className="z-50">
          <Popover.Popup className="max-h-(--available-height) w-80 max-w-[calc(100vw_-_2rem)] space-y-4 overflow-y-auto rounded-lg border bg-popover p-4 text-popover-foreground shadow-md outline-none">
            <UserAvatarProfile user={user} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function UserAvatarProfile({ user }: { user: User }) {
  const teamsQuery = useFetchAllTeamsQuery()
  const projectsQuery = useFetchAllProjectsQuery()
  const teams = useAppSelector((state) => selectTeamsByUser(state, user.id))
  const projects = useAppSelector((state) => selectProjectsByUser(state, user.id))
  const search = new URLSearchParams({ name: user.name })

  return (
    <>
      <Popover.Title className="sr-only">Profile for {user.name}</Popover.Title>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 text-sm [&>dt]:text-secondary-text [&>dd]:wrap-break-word">
        <dt>Full name</dt>
        <dd className="font-medium">{user.name}</dd>
        <dt>Email</dt>
        <dd>{user.email || 'Not provided'}</dd>
        <dt>Teams</dt>
        <dd>{teamsQuery.data ? teams.map(({ name }) => name).join(', ') || 'None' : <QueryFeedback resource="teams" {...teamsQuery} />}</dd>
        <dt>Working on</dt>
        <dd>{projectsQuery.data ? projects.map(({ name }) => name).join(', ') || 'None' : <QueryFeedback resource="projects" {...projectsQuery} />}</dd>
        <dt>Number of active tasks</dt>
        <dd className="tabular-nums">{user.assignedTasks.length}</dd>
      </dl>
      <Popover.Close
        nativeButton={false}
        render={<Link to={`/users?${search}`} className={buttonVariants({ variant: 'outline', size: 'sm' })} />}
      >
        View in Users
      </Popover.Close>
    </>
  )
}
