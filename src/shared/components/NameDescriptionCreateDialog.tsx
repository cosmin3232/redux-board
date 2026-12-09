import type { ReactElement } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CreateEntityDialog, type CreationFormControls } from './CreateEntityDialog'
import { Input } from './ui/input'
import { Button } from './ui/button'
import { notifyOperation } from '@/shared/utils/notifyOperation'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  description: z.string(),
})
type Values = z.infer<typeof schema>
interface Props {
  area: string
  trigger?: ReactElement
  onSubmit: (values: Values) => Promise<unknown>
}

export function NameDescriptionCreateDialog({ area, trigger, onSubmit }: Props) {
  return (
    <CreateEntityDialog area={area} trigger={trigger}>
      {(controls) => <CreationForm area={area} onSubmit={onSubmit} {...controls} />}
    </CreateEntityDialog>
  )
}

function CreationForm({ area, onSubmit, close, setSaving }: Props & CreationFormControls) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { name: '', description: '' },
  })
  async function submit(values: Values) {
    setSaving(true)
    try {
      await onSubmit(values)
      notifyOperation({ status: 'success', message: `${area} ${values.name} created successfully.` })
      close()
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : `Could not create ${area.toLowerCase()}. Please try again.` })
    } finally {
      setSaving(false)
    }
  }
  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="mt-5">
      <fieldset disabled={isSubmitting} className="grid gap-4 text-sm">
        <label className="grid gap-1">Name *
          <Input {...register('name')} autoFocus required aria-invalid={!!errors.name} aria-describedby={errors.name ? 'create-entity-name-error' : undefined} />
          {errors.name && <span id="create-entity-name-error" role="alert" className="text-destructive">{errors.name.message}</span>}
        </label>
        <label className="grid gap-1">Description
          <textarea {...register('description')} rows={3} className="rounded-md border bg-background px-3 py-2" />
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close}>Cancel</Button>
          <Button type="submit">{isSubmitting ? 'Creating...' : `Create ${area.toLowerCase()}`}</Button>
        </div>
      </fieldset>
    </form>
  )
}
