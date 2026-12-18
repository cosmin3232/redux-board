import { useId, useState, type ReactNode } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import type { Task } from '@/domain/tasks/task.types'
import { statusNames, taskStatuses } from '@/domain/tasks/taskStatus'
import type { TaskChanges } from '@/infrastructure/api/taskService'
import { UserAvatar } from '@/features/users/components/UserAvatar'
import { selectAllUsers } from '@/features/users/state/users.selectors'
import { RecordDate } from '@/shared/components/RecordDate'
import { Input } from '@/shared/components/ui/input'
import { Button } from '@/shared/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { useAppSelector } from '@/shared/hooks/redux'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { useUpdateTaskMutation } from '../state/tasks.api'
import { selectSubtasks } from '../state/tasks.selectors'
import { taskEditSchema, type TaskEditValues } from './taskEditSchema'
import { TaskStatusBadge } from './TaskStatusBadge'
import { TaskTags } from './TaskTags'
import { TaskTagsField } from './TaskTagsField'
import { addTaskTag } from './taskTagFields'
import { SubtaskList } from './SubtaskList'

interface TaskDetailsPanelProps {
  task: Task
  onClose: () => void
  onDelete?: (task: Task) => void
}

const selectClass = 'w-full rounded-md border bg-background p-2'

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(5rem,1fr)_minmax(0,2fr)] items-baseline gap-2">
      <dt className="text-secondary-text">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

function dateInputValue(timestamp: number) {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return ''
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function changeLocalDate(timestamp: number, input: string) {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return new Date(`${input}T00:00:00`).getTime()
  const [year, month, day] = input.split('-').map(Number)
  return date.setFullYear(year, month - 1, day)
}

export function TaskDetailsPanel({ task, onClose, onDelete }: TaskDetailsPanelProps) {
  const isAdmin = isCurrentUserAdmin()
  const dateErrorId = useId()
  const [editing, setEditing] = useState(false)
  const [activeTab, setActiveTab] = useState('details')
  const subtasks = useAppSelector((state) => selectSubtasks(state, task.id))
  const [updateTask, update] = useUpdateTaskMutation()
  const users = useAppSelector(selectAllUsers)
  const assignee = users.find((user) => user.id === task.taskOwner)
  const form = useForm<TaskEditValues>({
    resolver: zodResolver(taskEditSchema),
  })
  const { register, handleSubmit, reset, formState: { dirtyFields, errors, isSubmitting } } = form
  const saving = update.isLoading || isSubmitting

  function startEditing() {
    setActiveTab('details')
    update.reset()
    reset({
      statusId: task.statusId, priority: task.priority, taskOwner: task.taskOwner ?? '',
      creationDate: dateInputValue(task.createdAt), description: task.description,
      tags: task.tags, tagDraft: '',
    })
    setEditing(true)
  }

  async function save(values: TaskEditValues) {
    const changes: TaskChanges = {}
    if (dirtyFields.statusId) changes.statusId = values.statusId
    if (dirtyFields.priority) changes.priority = values.priority
    if (dirtyFields.taskOwner) changes.taskOwner = values.taskOwner || null
    if (dirtyFields.creationDate) changes.createdAt = changeLocalDate(task.createdAt, values.creationDate)
    if (dirtyFields.description) changes.description = values.description
    if (dirtyFields.tags || values.tagDraft.trim()) changes.tags = addTaskTag(values.tags, values.tagDraft)

    if (!Object.keys(changes).length) {
      setEditing(false)
      return
    }

    try {
      await updateTask({ id: task.id, changes }).unwrap()
      setEditing(false)
      notifyOperation({ status: 'success', message: 'Task details updated.' })
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : 'Could not update task details.' })
    }
  }

  return (
    <aside aria-label="Task details" className="h-full min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain rounded-md border p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground">{task.id}</span>
        <div className="flex items-center gap-1">
          {onDelete && (
            <Button type="button" size="icon-sm" variant="ghost" className="text-destructive" aria-label="Delete task" title="Delete task" disabled={saving} onClick={() => onDelete(task)}>
              <Trash2 aria-hidden="true" />
            </Button>
          )}
          <Button type="button" size="sm" variant="ghost" onClick={onClose} aria-label="Close task details">Close</Button>
        </div>
      </div>
      <h2 className="wrap-break-word text-lg font-semibold">{task.title}</h2>
      <Tabs value={activeTab} onValueChange={(value) => { if (typeof value === 'string') setActiveTab(value) }} className="gap-4">
        <TabsList aria-label="Task detail sections" variant="line" className="w-full">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="subtasks">
            Subtasks {subtasks.length > 0 && <span className="text-xs tabular-nums">({subtasks.length})</span>}
          </TabsTrigger>
          {isAdmin && <TabsTrigger value="activity">Activity</TabsTrigger>}
        </TabsList>
        <TabsContent value="details" keepMounted className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Details</h3>
            {!editing && (
              <Button type="button" size="icon-sm" variant="ghost" aria-label="Edit task details" title="Edit task details" onClick={startEditing}>
                <Pencil aria-hidden="true" />
              </Button>
            )}
          </div>
          {editing ? (
            <FormProvider {...form}>
              <form noValidate onSubmit={handleSubmit(save)} aria-label="Edit task details">
                <fieldset disabled={saving} className="space-y-4">
                  <dl className="space-y-3">
                    <DetailRow label="Status">
                      <select {...register('statusId')} aria-label="Status" className={selectClass} autoFocus>
                        {taskStatuses.map((statusId) => <option key={statusId} value={statusId}>{statusNames[statusId]}</option>)}
                      </select>
                    </DetailRow>
                    <DetailRow label="Priority">
                      <select {...register('priority')} aria-label="Priority" className={selectClass}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </DetailRow>
                    <DetailRow label="Assignee">
                      <select {...register('taskOwner')} aria-label="Assignee" className={selectClass}>
                        <option value="">Unassigned</option>
                        {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
                      </select>
                    </DetailRow>
                    <DetailRow label="Creation date">
                      <Input
                        {...register('creationDate')}
                        type="date"
                        aria-label="Creation date"
                        aria-invalid={!!errors.creationDate}
                        aria-describedby={errors.creationDate ? dateErrorId : undefined}
                        required
                      />
                      {errors.creationDate && <p id={dateErrorId} role="alert" className="text-destructive">{errors.creationDate.message}</p>}
                    </DetailRow>
                    <DetailRow label="Tags"><TaskTagsField showLabel={false} /></DetailRow>
                  </dl>
                  <label className="grid gap-1 border-t pt-3 font-medium">
                    Description
                    <textarea {...register('description')} rows={4} className={`${selectClass} font-normal`} />
                  </label>
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">{saving ? 'Saving…' : 'Save'}</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                  </div>
                </fieldset>
              </form>
            </FormProvider>
          ) : (
            <>
              <dl className="space-y-3">
                <DetailRow label="Status"><TaskStatusBadge statusId={task.statusId} /></DetailRow>
                <DetailRow label="Priority"><span className="capitalize">{task.priority}</span></DetailRow>
                <DetailRow label="Assignee">
                  {assignee ? (
                    <span className="flex items-center gap-2">
                      <UserAvatar user={assignee} size="sm" />
                      <span className="min-w-0 wrap-break-word">{assignee.name}</span>
                    </span>
                  ) : <span className="text-muted-foreground">Unassigned</span>}
                </DetailRow>
                <DetailRow label="Creation date"><RecordDate timestamp={task.createdAt} /></DetailRow>
                <DetailRow label="Tags">
                  {task.tags.length > 0 ? <TaskTags tags={task.tags} /> : <span className="text-muted-foreground">No tags</span>}
                </DetailRow>
              </dl>
              <section className="space-y-1 border-t pt-3">
                <h3 className="font-medium">Description</h3>
                <p className="whitespace-pre-wrap wrap-break-word text-muted-foreground">{task.description || 'No description yet.'}</p>
              </section>
            </>
          )}
        </TabsContent>
        <TabsContent value="subtasks">
          <SubtaskList tasks={subtasks} />
        </TabsContent>
        {isAdmin && (
          <TabsContent value="activity">
            <p className="text-muted-foreground">No task activity recorded yet.</p>
          </TabsContent>
        )}
      </Tabs>
    </aside>
  )
}
