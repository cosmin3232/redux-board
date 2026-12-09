import { Copy, FolderInput, MoreHorizontal, Trash2 } from 'lucide-react'
import type { Project } from '@/domain/projects/project.types'
import type { Task } from '@/domain/tasks/task.types'
import { useUnassignTasksFromProjectMutation } from '@/features/projects/state/projects.api'
import { selectAllProjects } from '@/features/projects/state/projects.selectors'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { useAppSelector } from '@/shared/hooks/redux'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { useCopyTaskMutation } from '../state/tasks.api'

export function TaskCardMenu({ task, onDelete }: { task: Task; onDelete?: (task: Task) => void }) {
  const projects = useAppSelector(selectAllProjects)
  const destinations = projects.filter(({ id }) => id !== task.projectId)
  const [moveTask, { isLoading: isMoving }] = useUnassignTasksFromProjectMutation()
  const [copyTask, { isLoading: isCopying }] = useCopyTaskMutation()
  const pending = isMoving || isCopying

  async function moveToProject(project: Project) {
    try {
      await moveTask({ projectId: task.projectId, destinationProjectId: project.id, taskIds: [task.id] }).unwrap()
      notifyOperation({ status: 'success', message: `${task.id} moved to ${project.name}.` })
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : 'Could not move task.' })
    }
  }

  async function copyCard() {
    try {
      const copy = await copyTask(task.id).unwrap()
      notifyOperation({ status: 'success', message: `${task.id} copied as ${copy.id}.` })
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : 'Could not copy task.' })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" size="icon-sm" variant="ghost" className="absolute right-1 top-1 z-10" />}
        aria-label={`Actions for ${task.id}`}
        disabled={pending}
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-max min-w-40">
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FolderInput aria-hidden="true" />Move to project
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-w-64">
            {destinations.length ? destinations.map((project) => (
              <DropdownMenuItem key={project.id} onClick={() => void moveToProject(project)}>
                <span className="min-w-0 truncate" title={project.name}>{project.name}</span>
              </DropdownMenuItem>
            )) : <DropdownMenuItem disabled>No other projects</DropdownMenuItem>}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onClick={() => void copyCard()}>
          <Copy aria-hidden="true" />Copy task
        </DropdownMenuItem>
        {onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => onDelete(task)}>
              <Trash2 aria-hidden="true" />Delete task
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
