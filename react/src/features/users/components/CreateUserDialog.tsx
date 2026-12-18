import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CreateEntityDialog, type CreationFormControls } from '@/shared/components/CreateEntityDialog'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { Button } from '@/shared/components/ui/button'
import { useFetchAllTeamsQuery } from '@/features/teams/state/teams.api'
import { selectAllTeams } from '@/features/teams/state/teams.selectors'
import { useAppSelector } from '@/shared/hooks/redux'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { useCreateUserMutation } from '../state/users.api'
import { UserProfileFields } from './UserProfileFields'
import { userProfileSchema } from './userProfileSchema'

const schema = userProfileSchema.extend({
  team: z.string().optional(),
})
type Values = z.infer<typeof schema>

export function CreateUserDialog() {
  return <CreateEntityDialog area="User">{(controls) => <CreateUserForm {...controls} />}</CreateEntityDialog>
}

function CreateUserForm({ close, setSaving }: CreationFormControls) {
  const teamsQuery = useFetchAllTeamsQuery()
  const teams = useAppSelector(selectAllTeams)
  const [createUser] = useCreateUserMutation()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', imgSrc: '', team: '', type: 'user', title: '', description: '' },
  })
  const { register, handleSubmit, formState: { isSubmitting } } = form
  async function submit({ title, team, ...values }: Values) {
    setSaving(true)
    try {
      const user = await createUser({ ...values, directTeamIds: team ? [team] : [], ...(title ? { title } : {}) }).unwrap()
      notifyOperation({ status: 'success', message: `User ${user.name} created successfully.` })
      close()
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : 'Could not create user. Please try again.' })
    } finally {
      setSaving(false)
    }
  }
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={handleSubmit(submit)} className="mt-5">
        <fieldset disabled={isSubmitting} className="grid gap-4 text-sm">
          <UserProfileFields />
          <label className="grid gap-1">Team (optional)
            <select {...register('team')} disabled={!teamsQuery.data} className="rounded-md border bg-background px-3 py-2">
              <option value="">No team</option>
              {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
            </select>
          </label>
          <QueryFeedback resource="teams" {...teamsQuery} />
          {teamsQuery.data && teams.length === 0 && <p role="status">No teams available. You can assign teams later.</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit">{isSubmitting ? 'Creating...' : 'Create user'}</Button>
          </div>
        </fieldset>
      </form>
    </FormProvider>
  )
}
