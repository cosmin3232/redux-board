import { useId } from 'react'
import { useFormContext, useFormState } from 'react-hook-form'
import { Input } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'
import type { UserProfileValues } from './userProfileSchema'

const fieldClass = 'min-w-0 w-full rounded-md border bg-background px-2 py-1.5'

const labels = {
  name: 'Name',
  email: 'Email',
  imgSrc: 'Profile image URL',
  type: 'User type',
  title: 'Role',
  description: 'Description',
} satisfies Record<keyof UserProfileValues, string>

export function UserProfileInput({ field, form }: { field: keyof UserProfileValues; form?: string }) {
  const errorId = useId()
  const { register, control } = useFormContext<UserProfileValues>()
  const { defaultValues, errors, isSubmitting } = useFormState({ control, name: field, exact: true })
  const error = errors[field]
  const props = {
    ...register(field),
    form,
    defaultValue: defaultValues?.[field],
    disabled: isSubmitting,
    'aria-label': labels[field],
    'aria-invalid': !!error,
    'aria-describedby': error ? errorId : undefined,
  }

  return (
    <>
      {field === 'name' && <Input {...props} autoFocus required className={form ? 'min-w-40' : undefined} />}
      {field === 'email' && <Input {...props} type="email" className={form ? 'min-w-44' : undefined} />}
      {field === 'imgSrc' && <Input {...props} className={form ? 'min-w-40' : undefined} />}
      {field === 'type' && (
        <select {...props} className={fieldClass}>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
      )}
      {field === 'title' && (
        <select {...props} className={fieldClass}>
          <option value="">No role</option>
          <option value="qa">QA</option>
          <option value="engineer">Engineer</option>
          <option value="product">Product</option>
          <option value="lead">Lead</option>
        </select>
      )}
      {field === 'description' && (
        <textarea {...props} rows={form ? 2 : 3} className={cn(fieldClass, form && 'min-w-44 align-middle')} />
      )}
      {error && <span id={errorId} role="alert" className="block text-xs text-destructive">{error.message}</span>}
    </>
  )
}

export function UserProfileFields() {
  return (
    <>
      <label className="grid gap-1">Name *<UserProfileInput field="name" /></label>
      <label className="grid gap-1">Email<UserProfileInput field="email" /></label>
      <label className="grid gap-1">Profile image URL<UserProfileInput field="imgSrc" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1">User type<UserProfileInput field="type" /></label>
        <label className="grid gap-1">Role<UserProfileInput field="title" /></label>
      </div>
      <label className="grid gap-1">Description<UserProfileInput field="description" /></label>
    </>
  )
}
