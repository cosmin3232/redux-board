import type { ColumnDef } from '@tanstack/react-table'
import { ArrowUpDown } from 'lucide-react'
import type { User } from '@/domain/users/user.types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { RecordDate } from '@/shared/components/RecordDate'
import { UserProjectsField, UserTeamsField } from './UserMembershipFields'
import { UserProfileInput } from './UserProfileFields'

export const makeUsersColumns = (editingId: string | null, formId: string): ColumnDef<User>[] => [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button variant="ghost" size="sm" disabled={editingId !== null} onClick={column.getToggleSortingHandler()}>
        Name <ArrowUpDown aria-hidden="true" />
      </Button>
    ),
    cell: ({ row }) => (
      <div>
        {row.id === editingId
          ? (
            <div className="grid gap-2">
              <UserProfileInput field="name" form={formId} />
              <label className="grid gap-1 text-xs text-muted-foreground">
                Profile image URL
                <UserProfileInput field="imgSrc" form={formId} />
              </label>
            </div>
          )
          : <p className="font-medium">{row.original.name}</p>}
        <p className="font-mono text-xs text-muted-foreground">{row.original.id}</p>
      </div>
    ),
  },
  {
    accessorKey: 'email', header: 'Email',
    cell: ({ row }) => row.id === editingId
      ? <UserProfileInput field="email" form={formId} />
      : <span>{row.original.email || '—'}</span>,
  },
  {
    accessorKey: 'title', header: 'Role',
    cell: ({ row }) => row.id === editingId
      ? <UserProfileInput field="title" form={formId} />
      : <span className="capitalize">{row.original.title ?? '—'}</span>,
  },
  {
    accessorKey: 'type', header: 'Type',
    cell: ({ row }) => row.id === editingId
      ? <UserProfileInput field="type" form={formId} />
      : <Badge variant="secondary" className="capitalize">{row.original.type}</Badge>,
  },
  {
    id: 'teams', accessorFn: (user) => user.assignedTeams.length, header: 'Teams',
    cell: ({ row, getValue }) => row.id === editingId ? <UserTeamsField /> : getValue<number>(),
  },
  {
    id: 'projects', accessorFn: (user) => user.assignedProjects.length, header: 'Projects',
    cell: ({ row, getValue }) => row.id === editingId ? <UserProjectsField /> : getValue<number>(),
  },
  {
    id: 'tasks', accessorFn: (user) => user.assignedTasks.length,
    header: ({ column }) => (
      <Button variant="ghost" size="sm" disabled={editingId !== null} onClick={column.getToggleSortingHandler()}>
        Tasks <ArrowUpDown aria-hidden="true" />
      </Button>
    ),
  },
  {
    accessorKey: 'description', header: 'Description',
    cell: ({ row }) => row.id === editingId
      ? <UserProfileInput field="description" form={formId} />
      : <p className="max-w-64 truncate" title={row.original.description}>{row.original.description || '—'}</p>,
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <Button variant="ghost" size="sm" disabled={editingId !== null} onClick={column.getToggleSortingHandler()}>
        Created <ArrowUpDown aria-hidden="true" />
      </Button>
    ),
    cell: ({ row }) => <RecordDate timestamp={row.original.createdAt} />,
  },
  {
    accessorKey: 'updatedAt', header: 'Updated',
    cell: ({ row }) => <RecordDate timestamp={row.original.updatedAt} />,
  },
]
