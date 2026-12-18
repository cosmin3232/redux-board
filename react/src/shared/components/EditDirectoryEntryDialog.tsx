import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { getMembershipChanges, type MembershipChanges } from '@/domain/membershipChanges'
import type { Project } from '@/domain/projects/project.types'
import type { Team } from '@/domain/teams/team.types'
import { useFetchAllTeamsQuery } from '@/features/teams/state/teams.api'
import { selectAllTeams } from '@/features/teams/state/teams.selectors'
import { useFetchAllUsersQuery } from '@/features/users/state/users.api'
import { selectAllUsers } from '@/features/users/state/users.selectors'
import { useAppSelector } from '@/shared/hooks/redux'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { ConfirmationDialog } from './ConfirmationDialog'
import { CreateEntityDialog, type CreationFormControls } from './CreateEntityDialog'
import { MembershipDropdown } from './MembershipDropdown'
import { QueryFeedback } from './QueryFeedback'
import { Button } from './ui/button'
import { Input } from './ui/input'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a title.'),
  description: z.string(),
  userIds: z.array(z.string()),
  teamIds: z.array(z.string()),
})
type Values = z.infer<typeof schema>
type Changes = Partial<Pick<Values, 'name' | 'description'>> & {
  users?: MembershipChanges
  teams?: MembershipChanges
}
type Props = (
  | { area: 'project'; entry: Pick<Project, 'id' | 'name' | 'description' | 'assignedUsers' | 'assignedTeams'> }
  | { area: 'team'; entry: Pick<Team, 'id' | 'name' | 'description' | 'assignedProjects'> }
) & {
  onSave: (changes: Changes) => Promise<unknown>
  onDelete?: () => Promise<unknown>
}

export function EditDirectoryEntryDialog(props: Props) {
  const { area, entry } = props
  return (
    <CreateEntityDialog
      area={area}
      title={`Edit ${area}`}
      description={`Update the details and assignments for ${entry.name}.`}
      trigger={(
        <Button type="button" size="icon-sm" variant="ghost" title={`Edit ${entry.name}`} aria-label={`Edit ${area} ${entry.name}`}>
          <Pencil aria-hidden="true" />
        </Button>
      )}
    >
      {(controls) => <EditDirectoryEntryContent {...props} {...controls} />}
    </CreateEntityDialog>
  )
}

function EditDirectoryEntryContent(props: Props & CreationFormControls) {
  const { area, entry } = props
  const usersQuery = useFetchAllUsersQuery()
  const teamsQuery = useFetchAllTeamsQuery(undefined, { skip: area === 'team' })
  const users = useAppSelector(selectAllUsers)
  const teams = useAppSelector(selectAllTeams)
  if (!usersQuery.data) return <div className="mt-5"><QueryFeedback resource="users" {...usersQuery} /></div>
  if (area === 'project' && !teamsQuery.data) return <div className="mt-5"><QueryFeedback resource="teams" {...teamsQuery} /></div>

  const inheritedUserIds = area === 'team'
    ? new Set(users.filter((user) => user.assignedProjects.some((id) => entry.assignedProjects.includes(id))).map(({ id }) => id))
    : undefined
  const userIds = area === 'project' ? entry.assignedUsers : users.filter((user) => user.directTeamIds.includes(entry.id)).map(({ id }) => id)
  const defaultValues = {
    name: entry.name, description: entry.description ?? '', userIds: [...userIds].sort(),
    teamIds: area === 'project' ? [...entry.assignedTeams].sort() : [],
  }

  return <EditDirectoryEntryForm {...props} users={users} teams={teams} inheritedUserIds={inheritedUserIds} defaultValues={defaultValues} />
}

function EditDirectoryEntryForm({ area, entry, onSave, onDelete, close, setSaving, users, teams, inheritedUserIds, defaultValues }: Props & CreationFormControls & {
  users: { id: string; name: string }[]
  teams: { id: string; name: string }[]
  inheritedUserIds?: ReadonlySet<string>
  defaultValues: Values
}) {
  const titleErrorId = useId()
  const [confirming, setConfirming] = useState(false)
  const [originalValues] = useState(defaultValues)
  const { control, register, handleSubmit, formState: { dirtyFields, errors, isDirty, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: originalValues,
  })
  const busy = confirming || isSubmitting

  function changeConfirmation(open: boolean) {
    setConfirming(open)
    setSaving(open)
  }

  async function save(values: Values) {
    if (!isDirty) return
    const changes: Changes = {}
    if (dirtyFields.name) changes.name = values.name
    if (dirtyFields.description) changes.description = values.description
    const editedUsers = getMembershipChanges(originalValues.userIds, values.userIds)
    const editedTeams = getMembershipChanges(originalValues.teamIds, values.teamIds)
    if (editedUsers) changes.users = editedUsers
    if (editedTeams) changes.teams = editedTeams
    if (!Object.keys(changes).length) return

    setSaving(true)
    try {
      await onSave(changes)
      notifyOperation({ status: 'success', message: `${values.name} updated.` })
      close()
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : `Could not update ${area}.` })
    } finally {
      setSaving(false)
    }
  }

  async function remove(deleteEntry: () => Promise<unknown>) {
    await deleteEntry()
    notifyOperation({ status: 'success', message: `${entry.name} deleted.` })
    close()
  }

  return (
    <>
      <form noValidate onSubmit={handleSubmit(save)} className="mt-5">
        <fieldset disabled={busy} className="grid gap-4 text-sm">
          <label className="grid gap-1 font-medium">
            Title
            <Input {...register('name')} defaultValue={originalValues.name} autoFocus required aria-invalid={!!errors.name} aria-describedby={errors.name ? titleErrorId : undefined} />
            {errors.name && <span id={titleErrorId} role="alert" className="text-destructive">{errors.name.message}</span>}
          </label>
          <label className="grid gap-1 font-medium">
            Description
            <textarea {...register('description')} defaultValue={originalValues.description} rows={3} className="rounded-md border bg-background px-3 py-2 font-normal" />
          </label>
          <div className="space-y-1.5">
            <p className="font-medium">Assigned users</p>
            <Controller control={control} name="userIds" render={({ field }) => (
              <MembershipDropdown
                resource="users"
                label="Choose assigned users"
                menuLabel={area === 'team' ? 'Direct team members' : 'Project users'}
                options={users}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={busy}
                inheritedIds={inheritedUserIds}
                showSelection
              />
            )} />
            {inheritedUserIds?.size ? <p className="text-xs text-muted-foreground">Memberships marked Via project are managed on the project.</p> : null}
          </div>
          {area === 'project' && (
            <div className="space-y-1.5">
              <p className="font-medium">Assigned teams</p>
              <Controller control={control} name="teamIds" render={({ field }) => (
                <MembershipDropdown
                  resource="teams"
                  label="Choose assigned teams"
                  menuLabel="Project teams"
                  options={teams}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={busy}
                  showSelection
                />
              )} />
            </div>
          )}
          <div className="flex items-center gap-2">
            {onDelete && (
              <Button type="button" size="icon-sm" variant="destructive" aria-label={`Delete ${area}`} title={`Delete ${area}`} onClick={() => changeConfirmation(true)}>
                <Trash2 aria-hidden="true" />
              </Button>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" disabled={!isDirty || busy}>{isSubmitting ? 'Saving...' : 'Save changes'}</Button>
            </div>
          </div>
        </fieldset>
      </form>
      {onDelete && confirming && (
        <ConfirmationDialog
          open
          onOpenChange={changeConfirmation}
          title={`Delete ${entry.name}?`}
          description={`This will permanently remove the ${area}.`}
          confirmLabel={`Delete ${area}`}
          pendingLabel="Deleting..."
          destructive
          onSubmit={() => remove(onDelete)}
        />
      )}
    </>
  )
}
