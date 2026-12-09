import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Task } from '@/domain/tasks/task.types'
import type { Project } from '@/domain/projects/project.types'
import { cardTypes } from '@/domain/tasks/cardTypes'
import { CreateEntityDialog, type CreationFormControls } from '@/shared/components/CreateEntityDialog'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { useAppSelector } from '@/shared/hooks/redux'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { selectAllUsers } from '@/features/users/state/users.selectors'
import { selectAllTeams } from '@/features/teams/state/teams.selectors'
import { useFetchAllTeamsQuery } from '@/features/teams/state/teams.api'
import { useCreateTaskMutation } from '../state/tasks.api'
import { taskCreateSchema, type TaskCreateValues } from './taskCreateSchema'
import { TaskTagsField } from './TaskTagsField'
import { addTaskTag } from './taskTagFields'

interface CreateTaskDialogProps {
  project: Pick<Project, 'id' | 'name'>
  onCreated: (task: Task) => void
}

export function CreateTaskDialog(props: CreateTaskDialogProps) {
  return (
    <CreateEntityDialog area="Task" triggerLabel="Add Task" title="Add task" description="Enter the task details.">
      {(controls) => <CreateTaskForm {...props} {...controls} />}
    </CreateEntityDialog>
  )
}

function CreateTaskForm({ project, onCreated, close, setSaving }: CreateTaskDialogProps & CreationFormControls) {
  const users = useAppSelector(selectAllUsers)
  const teamsQuery = useFetchAllTeamsQuery()
  const teams = useAppSelector(selectAllTeams)
  const [createTask] = useCreateTaskMutation()
  const form = useForm<TaskCreateValues>({
    resolver: zodResolver(taskCreateSchema),
    defaultValues: {
      title: '', description: '',
      priority: 'medium', label: 'story', taskOwner: '', teamId: '',
      tags: [], tagDraft: '',
    },
  })
  const { register, handleSubmit, formState: { errors, isSubmitting } } = form

  async function submit({ tagDraft, tags, ...values }: TaskCreateValues) {
    setSaving(true)
    try {
      const task = await createTask({
        ...values,
        projectId: project.id,
        tags: addTaskTag(tags, tagDraft),
        taskOwner: values.taskOwner || null, teamId: values.teamId || null,
      }).unwrap()
      close()
      onCreated(task)
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : 'Could not create task. Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  const selectClass = 'w-full rounded-md border bg-background px-3 py-2'
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={handleSubmit(submit)} className="mt-5">
        <fieldset disabled={isSubmitting} className="grid gap-4 text-sm">
          <label className="grid gap-1">Title *
            <Input {...register('title')} autoFocus required aria-invalid={!!errors.title} aria-describedby={errors.title ? 'create-task-title-error' : undefined} />
            {errors.title && <span id="create-task-title-error" role="alert" className="text-destructive">{errors.title.message}</span>}
          </label>
          <div className="space-y-1">
            <p className="text-muted-foreground">Project</p>
            <p>{project.name}</p>
          </div>
          <label className="grid gap-1">Description
            <textarea {...register('description')} rows={3} className={selectClass} />
          </label>
          <TaskTagsField />
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1">Priority
              <select {...register('priority')} className={selectClass}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </select>
            </label>
            <label className="grid gap-1">Card type
              <select {...register('label')} className={selectClass}>
                <option value="">No type</option>
                {cardTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
          </div>
          <label className="grid gap-1">Assignee
            <select {...register('taskOwner')} className={selectClass}>
              <option value="">Unassigned</option>
              {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1">Team
            <select {...register('teamId')} disabled={!teamsQuery.data} className={selectClass}>
              <option value="">Unassigned</option>
              {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
            </select>
          </label>
          <QueryFeedback resource="teams" {...teamsQuery} />
          <p className="text-xs text-muted-foreground">New tasks start in TO DO.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit">{isSubmitting ? 'Creating...' : 'Create task'}</Button>
          </div>
        </fieldset>
      </form>
    </FormProvider>
  )
}
