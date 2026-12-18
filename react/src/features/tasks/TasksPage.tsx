import { lazy, Suspense, useState } from 'react'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import type { Task, TaskId } from '@/domain/tasks/task.types'
import type { Project } from '@/domain/projects/project.types'
import { ProjectAvatars } from '@/features/projects/components/ProjectAvatars'
import { ConfirmationDialog } from '@/shared/components/ConfirmationDialog'
import { PageHeading } from '@/shared/components/PageHeading'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { useAppSelector } from '@/shared/hooks/redux'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { CreateTaskDialog } from './components/CreateTaskDialog'
import { TaskBoard } from './components/TaskBoard'
import { TaskDetailsPanel } from './components/TaskDetailsPanel'
import { TaskStatusBadge } from './components/TaskStatusBadge'
import { TaskTags } from './components/TaskTags'
import { TaskViewSplit } from './components/TaskViewSplit'
import { useDeleteTaskMutation } from './state/tasks.api'
import { selectTasksForProject, selectTaskById } from './state/tasks.selectors'

const TaskAnalytics = lazy(() => import('./components/TaskAnalytics'))

export function TasksPage({ project }: { project: Pick<Project, 'id' | 'name'> }) {
  const isAdmin = isCurrentUserAdmin()
  const projectId = project.id
  const tasks = useAppSelector((state) => selectTasksForProject(state, projectId))
  const [selectedId, selectTask] = useState<TaskId | null>(null)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const confirmDelete = isAdmin ? setTaskToDelete : undefined
  const [deleteTask] = useDeleteTaskMutation()
  const selectedTask = useAppSelector((state) => selectedId === null ? undefined : selectTaskById(state, selectedId))
  const selected = selectedTask?.projectId === projectId ? selectedTask : undefined

  function handleCreated(task: Task) {
    notifyOperation({ status: 'success', message: `Task ${task.id} created successfully.` })
    selectTask(task.id)
  }

  async function handleDelete(task: Task) {
    await deleteTask(task.id).unwrap()
    selectTask((current) => current === task.id ? null : current)
    notifyOperation({ status: 'success', message: `Task ${task.id} deleted successfully.` })
  }

  const details = selected && (
    <TaskDetailsPanel key={selected.id} task={selected} onClose={() => selectTask(null)} onDelete={confirmDelete} />
  )

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-5 pb-4">
      <PageHeading
        title={project.name}
        action={
          <div className="flex shrink-0 items-center gap-3">
            <ProjectAvatars projectId={projectId} />
            <CreateTaskDialog project={project} onCreated={handleCreated} />
          </div>
        }
      />
      <Tabs
        defaultValue="board"
        onValueChange={(tab) => {
          if (tab === 'list' || tab === 'analytics') selectTask(null)
        }}
        className="min-h-0 min-w-0 flex-1 gap-5"
      >
        <TabsList variant="line" aria-label="Task views" className="shrink-0">
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>
        <TabsContent value="board" className="min-h-0 min-w-0 overflow-hidden">
          <TaskBoard
            projectId={projectId}
            selectedTaskId={selected?.id}
            onSelect={selectTask}
            onDelete={confirmDelete}
            details={details}
          />
        </TabsContent>
        <TabsContent value="list" className="min-h-0 overflow-hidden">
          <TaskViewSplit details={details}>
            {tasks.length ? (
              <ul className="h-full min-h-0 divide-y overflow-y-auto">
                {tasks.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => selectTask(task.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-sm p-3 text-left hover:bg-hover"
                    >
                      <span className="min-w-0 space-y-1 break-words">
                        <span className="block">{task.title}</span>
                        <TaskTags tags={task.tags} compact />
                      </span>
                      <TaskStatusBadge statusId={task.statusId} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted-foreground">No tasks yet.</p>}
          </TaskViewSplit>
        </TabsContent>
        <TabsContent value="analytics" className="min-h-0 overflow-hidden">
          <TaskViewSplit details={details}>
            <Suspense fallback={<p role="status" className="text-muted-foreground">Loading analytics…</p>}>
              <TaskAnalytics projectId={projectId} />
            </Suspense>
          </TaskViewSplit>
        </TabsContent>
      </Tabs>
      {isAdmin && taskToDelete && (
        <ConfirmationDialog
          open
          onOpenChange={(open) => { if (!open) setTaskToDelete(null) }}
          title={`Delete ${taskToDelete.id}?`}
          description={`"${taskToDelete.title}" will be permanently deleted. This action cannot be undone.`}
          confirmLabel="Delete task"
          pendingLabel="Deleting..."
          destructive
          onSubmit={() => handleDelete(taskToDelete)}
        />
      )}
    </section>
  )
}




