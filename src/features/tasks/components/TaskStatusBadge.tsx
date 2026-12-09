import { Badge } from '@/shared/components/ui/badge'
import { statusNames } from '@/domain/tasks/taskStatus'
import type { TaskStatus } from '@/domain/tasks/task.types'

export function TaskStatusBadge({ statusId }: { statusId: TaskStatus }) {
  return (
    <Badge variant="secondary" className={statusId === 'done' ? 'bg-success/15 text-success' : undefined}>
      {statusNames[statusId] ?? statusId}
    </Badge>
  )
}

