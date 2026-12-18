import { MemberAvatars } from '@/features/users/components/MemberAvatars'
import { selectUsersByProject } from '@/features/users/state/users.selectors'
import { useAppSelector } from '@/shared/hooks/redux'

export function ProjectAvatars({ projectId }: { projectId: string }) {
  const users = useAppSelector((state) => selectUsersByProject(state, projectId))
  return <MemberAvatars users={users} label="Project members" />
}
