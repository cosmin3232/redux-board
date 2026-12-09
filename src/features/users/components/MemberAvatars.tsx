import type { User } from '@/domain/users/user.types'
import { AvatarGroup, AvatarGroupCount } from '@/shared/components/ui/avatar'
import { UserAvatar } from './UserAvatar'

const visibleCount = 2

export function MemberAvatars({ users, label }: { users: User[]; label: string }) {
  if (users.length === 0) return null
  const remaining = users.length - visibleCount

  return (
    <AvatarGroup role="group" aria-label={label}>
      {users.slice(0, visibleCount).map((user) => <UserAvatar key={user.id} user={user} />)}
      {remaining > 0 && (
        <AvatarGroupCount role="img" aria-label={`${remaining} more members`}>
          +{remaining}
        </AvatarGroupCount>
      )}
    </AvatarGroup>
  )
}
