import { useDroppable } from '@dnd-kit/react'
import type { Task, TaskId } from '@/domain/tasks/task.types'
import { TaskCard } from '@/features/tasks/components/TaskCard'

interface BoardColumnProps {
  id: string
  status: string
  tasks: Task[]
  selectedTaskId?: TaskId
  onSelect: (task: Task) => void
  onDelete?: (task: Task) => void
}

export function BoardColumn({ id, status, tasks, selectedTaskId, onSelect, onDelete }: BoardColumnProps) {
  const { ref, isDropTarget } = useDroppable({ id })

  return (
    <section ref={ref} aria-label={status} data-target={isDropTarget}
      className="flex min-h-full min-w-0 flex-col rounded-lg bg-muted/60 p-3 data-[target=true]:ring-2 data-[target=true]:ring-inset data-[target=true]:ring-primary">
      <h2 className="mb-3 shrink-0 text-sm font-semibold">{status}</h2>
      <ul aria-label={`${status} tasks`} className="space-y-2">
        {tasks.map((task) => (
          <li key={task.id}><TaskCard task={task} active={task.id === selectedTaskId} onSelect={onSelect} onDelete={onDelete} /></li>
        ))}
      </ul>
    </section>
  )
}
