import type { ComponentProps, ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { DirectoryCard } from './DirectoryCard'

interface DirectoryEntry {
  id: string
  name: string
  description?: string
  assignedUsers: string[]
  assignedTasks: string[]
}

const colors = [
  '#6D48B5', '#295FAD', '#1A716B', '#A54578',
  '#AD4D35', '#3F7040', '#4D55A7', '#934D38',
  '#28718B', '#784997', '#A03550', '#536C31',
]

function colorForEntry(id: string) {
  let hash = 0
  for (const character of id) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0
  return colors[hash % colors.length]
}

export function DirectoryGrid<Entry extends DirectoryEntry>({ entries, label, createAction, getLink, renderEditAction }: {
  entries: Entry[]
  label: string
  createAction: ReactNode
  getLink?: (id: string) => string
  renderEditAction?: (entry: Entry) => ReactNode
}) {
  return (
    <ul aria-label={label} className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {entries.map((entry) => (
        <li key={entry.id} className="min-w-0">
          <DirectoryCard
            name={entry.name}
            description={entry.description}
            userCount={entry.assignedUsers.length}
            taskCount={entry.assignedTasks.length}
            color={colorForEntry(entry.id)}
            to={getLink?.(entry.id)}
            editAction={renderEditAction?.(entry)}
          />
        </li>
      ))}
      <li>{createAction}</li>
    </ul>
  )
}

export function DirectoryCreateButton({ children, className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn('flex h-full min-h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dotted border-border p-4 text-sm font-medium text-secondary-text transition-colors hover:border-primary hover:bg-primary-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring', className)}
      {...props}
    >
      <Plus className="size-6" aria-hidden="true" />
      {children}
    </button>
  )
}
