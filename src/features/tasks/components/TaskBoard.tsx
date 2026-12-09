import type { ReactNode } from 'react'
import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react'
import type { Task, TaskId } from '@/domain/tasks/task.types'
import { BoardColumn } from '@/features/board/BoardColumn'
import { useAppSelector } from '@/shared/hooks/redux'
import { useUpdateTaskStatusMutation } from '../state/tasks.api'
import { selectBoardColumns } from '../state/tasks.selectors'
import { TaskViewSplit } from './TaskViewSplit'

interface TaskBoardProps {
  projectId: string
  selectedTaskId?: TaskId
  onSelect: (id: TaskId) => void
  onDelete?: (task: Task) => void
  details: ReactNode
}

export function TaskBoard({ projectId, selectedTaskId, onSelect, onDelete, details }: TaskBoardProps) {
  const columns = useAppSelector((state) => selectBoardColumns(state, projectId))
  const [updateTaskStatus, { isError }] = useUpdateTaskStatusMutation()

  function moveCard({ operation, canceled }: DragEndEvent) {
    const taskId = operation.source?.id
    if (canceled || typeof taskId !== 'string') return
    const source = columns.find((column) => column.tasks.some((task) => task.id === taskId))
    const destination = columns.find((column) => column.id === operation.target?.id)
    if (source && destination && source.id !== destination.id) {
      void updateTaskStatus({ id: taskId, statusId: destination.id })
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="shrink-0 space-y-2 empty:hidden">
        {columns.every((column) => column.tasks.length === 0) && (
          <p role="status" className="text-sm text-muted-foreground">No tasks in this project.</p>
        )}
        {isError && <p role="alert">Could not move the task. Please try again.</p>}
      </div>
      <div className="min-h-0 flex-1">
        <TaskViewSplit details={details}>
          <div
            role="region"
            aria-label="Task board"
            tabIndex={0}
            className="h-full min-h-0 min-w-0 overflow-auto overscroll-contain focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <DragDropProvider onDragEnd={moveCard}>
              <div className="grid min-h-full min-w-[46rem] grid-cols-4 gap-3">
                {columns.map((column) => (
                  <BoardColumn key={column.id} {...column} selectedTaskId={selectedTaskId} onSelect={(task) => onSelect(task.id)} onDelete={onDelete} />
                ))}
              </div>
            </DragDropProvider>
          </div>
        </TaskViewSplit>
      </div>
    </div>
  )
}
