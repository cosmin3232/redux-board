import { UserAvatar } from '@/features/users/components/UserAvatar'
import { selectUserById } from '@/features/users/state/users.selectors'
import { useAppSelector } from '@/shared/hooks/redux'
import { GripVertical, UserRound } from 'lucide-react'
import { useDraggable } from '@dnd-kit/react'
import type { Task } from '@/domain/tasks/task.types'
import { isCardType } from '@/domain/tasks/cardTypes'
import { Card, CardTitle } from '@/shared/components/ui/card'
import { Badge } from '@/shared/components/ui/badge'
import { TaskCardMenu } from './TaskCardMenu'
import { TaskTags } from './TaskTags'

export function TaskCard({ task, active = false, onSelect, onDelete }: { task: Task; active?: boolean; onSelect: (task: Task) => void; onDelete?: (task: Task) => void }) {
  const { ref, handleRef } = useDraggable({ id: task.id })
  const assignee = useAppSelector((state) => task.taskOwner ? selectUserById(state, task.taskOwner) : undefined)
  const type = (isCardType(task.label) ? task.label : '')

  return (
    <Card ref={ref} size="sm" data-type={type} data-active={active ? '' : undefined} className="relative h-[125px] w-full min-w-0 max-w-sm justify-between gap-1 rounded-md border-l-4 border-l-primary p-3 shadow-sm hover:bg-muted/40 data-active:ring-2 data-active:ring-accent data-[type=bug]:border-l-bug data-[type=story]:border-l-success light:not-data-[active]:hover:bg-hover light:data-active:bg-selected light:data-active:ring-primary">
      <span className="pr-14 font-mono text-xs text-muted-foreground">{task.id}</span>
      <button ref={handleRef} type="button" aria-label={`Move ${task.id}`} title="Drag to change status"
        className="absolute right-9 top-1 z-10 grid size-8 touch-none cursor-grab place-items-center rounded text-muted-foreground hover:bg-hover active:cursor-grabbing">
        <GripVertical size={16} aria-hidden="true" />
      </button>
      <TaskCardMenu task={task} onDelete={onDelete} />
      <CardTitle className="min-w-0">
        <button
          type="button"
          title={task.title}
          aria-expanded={active}
          onClick={() => onSelect(task)}
          className="block w-full cursor-pointer truncate text-left after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset"
        >
          {task.title}
        </button>
      </CardTitle>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          {type && <Badge variant="secondary" className="shrink-0 capitalize">{type}</Badge>}
          <TaskTags tags={task.tags} compact />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {assignee ? <UserAvatar user={assignee} size="sm" className="z-10 size-7" /> : (
            <>
              <span className="text-xs text-muted-foreground">Unassigned</span>
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
                <UserRound size={14} />
              </span>
            </>
          )}
        </div>
      </div>
    </Card>
  )
}
