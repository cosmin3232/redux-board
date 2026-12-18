import type { Task } from '@/domain/tasks/task.types'
import { TaskStatusBadge } from './TaskStatusBadge'

export function SubtaskList({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) return <p className="text-muted-foreground">No subtasks yet.</p>

  return (
    <ul className="divide-y rounded-md border">
      {tasks.map(({ id, title, statusId }) => (
        <li key={id} className="flex items-start justify-between gap-2 p-2.5">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted-foreground">{id}</p>
            <p className="wrap-break-word font-medium">{title}</p>
          </div>
          <TaskStatusBadge statusId={statusId} />
        </li>
      ))}
    </ul>
  )
}
