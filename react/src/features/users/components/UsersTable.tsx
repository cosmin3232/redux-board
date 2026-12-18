import { useCallback, useId, useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Check, Pencil, X } from 'lucide-react'
import { FormProvider, useForm, useFormState } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getMembershipChanges } from '@/domain/membershipChanges'
import type { User } from '@/domain/users/user.types'
import type { UserChanges } from '@/domain/users/user.commands'
import { DataTable } from '@/shared/components/DataTable'
import { Button } from '@/shared/components/ui/button'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { useUpdateUserMutation } from '../state/users.api'
import { userEditSchema, type UserEditValues } from './userProfileSchema'
import { makeUsersColumns } from './users.columns'

function EditActions({ formId, onCancel }: { formId: string; onCancel: () => void }) {
  const { isDirty, isSubmitting } = useFormState<UserEditValues>()
  return (
    <div className="flex items-center gap-1">
      <Button
        type="submit"
        form={formId}
        size="icon-sm"
        aria-label={isSubmitting ? 'Saving changes' : 'Save changes'}
        title={isSubmitting ? 'Saving changes' : 'Save changes'}
        disabled={!isDirty || isSubmitting}
      >
        <Check aria-hidden="true" />
      </Button>
      <Button type="button" size="icon-sm" variant="ghost" aria-label="Cancel edit" title="Cancel edit" disabled={isSubmitting} onClick={onCancel}>
        <X aria-hidden="true" />
      </Button>
    </div>
  )
}

export function UsersTable({ users, nameFilter, onNameFilterChange }: {
  users: User[]
  nameFilter: string
  onNameFilterChange: (value: string) => void
}) {
  const tableId = useId()
  const formId = `${tableId}-edit-user`
  const [editingId, setEditingId] = useState<string | null>(null)
  const activeId = users.some((user) => user.id === editingId) ? editingId : null
  const [updateUser] = useUpdateUserMutation()
  const form = useForm<UserEditValues>({ resolver: zodResolver(userEditSchema) })
  const { reset, formState: { defaultValues, dirtyFields } } = form

  const startEditor = useCallback((user: User) => {
    reset({
      name: user.name, email: user.email, imgSrc: user.imgSrc,
      type: user.type, title: user.title ?? '', description: user.description ?? '',
      directTeamIds: [...user.directTeamIds].sort(),
      assignedProjects: [...user.assignedProjects].sort(),
    })
    setEditingId(user.id)
  }, [reset])

  const closeEditor = useCallback((id: string) => {
    setEditingId(null)
    requestAnimationFrame(() => document.getElementById(`${tableId}-edit-${id}`)?.focus())
  }, [tableId])

  async function save(values: UserEditValues) {
    if (activeId === null) return
    const changes: UserChanges = {}
    if (dirtyFields.name) changes.name = values.name
    if (dirtyFields.email) changes.email = values.email
    if (dirtyFields.imgSrc) changes.imgSrc = values.imgSrc
    if (dirtyFields.type) changes.type = values.type
    if (dirtyFields.title) changes.title = values.title || null
    if (dirtyFields.description) changes.description = values.description
    const directTeamIds = getMembershipChanges(defaultValues?.directTeamIds?.filter((id) => id !== undefined) ?? [], values.directTeamIds)
    const assignedProjects = getMembershipChanges(defaultValues?.assignedProjects?.filter((id) => id !== undefined) ?? [], values.assignedProjects)
    if (directTeamIds) changes.directTeamIds = directTeamIds
    if (assignedProjects) changes.assignedProjects = assignedProjects
    if (Object.keys(changes).length === 0) return

    try {
      const updated = await updateUser({ id: activeId, changes }).unwrap()
      notifyOperation({ status: 'success', message: `User ${updated.name} updated.` })
      closeEditor(activeId)
    } catch (error) {
      notifyOperation({ status: 'error', message: typeof error === 'string' ? error : 'Could not update user. Please try again.' })
    }
  }

  const columns = useMemo<ColumnDef<User>[]>(() => [
    ...makeUsersColumns(activeId, formId),
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => row.id === activeId ? (
        <EditActions formId={formId} onCancel={() => closeEditor(row.id)} />
      ) : (
        <Button
          id={`${tableId}-edit-${row.id}`}
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={`Edit ${row.original.name}`}
          title={`Edit ${row.original.name}`}
          disabled={activeId !== null}
          onClick={() => startEditor(row.original)}
        >
          <Pencil aria-hidden="true" />
        </Button>
      ),
    },
  ], [activeId, closeEditor, formId, startEditor, tableId])

  return (
    <FormProvider {...form}>
      {/* Each editable cell points to this form without wrapping a table row. */}
      <form id={formId} noValidate onSubmit={form.handleSubmit(save)} />
      <DataTable
        columns={columns} data={users} label="Users"
        search={{ columnId: 'name', value: nameFilter, onChange: onNameFilterChange }}
        lockNavigation={activeId !== null}
      />
    </FormProvider>
  )
}
