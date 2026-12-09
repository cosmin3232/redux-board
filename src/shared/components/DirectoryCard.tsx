import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/shared/utils/cn'
import { Card, CardDescription, CardTitle } from '@/shared/components/ui/card'

interface DirectoryCardProps {
  name: string
  description?: string
  userCount: number
  taskCount: number
  color: string
  to?: string
  editAction?: ReactNode
}

const nameSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const maxNameLength = 20

export function DirectoryCard({ name, description, userCount, taskCount, color, to, editAction }: DirectoryCardProps) {
  const summary = description?.trim()
  const characters = Array.from(nameSegmenter.segment(name.trim()), ({ segment }) => segment)
  const initial = characters[0]?.toUpperCase()
  const displayName = characters.length > maxNameLength ? `${characters.slice(0, maxNameLength).join('')}…` : name

  const layout = 'flex min-h-36 flex-1 flex-col items-start gap-3 rounded-xl p-4'
  const content = (
    <>
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg text-base font-semibold text-white" style={{ backgroundColor: color }}>
        {initial}
      </span>
      <div className="w-full min-w-0 space-y-1">
        <CardTitle className="truncate" title={name}>
          <span aria-hidden="true">{displayName}</span>
          <span className="sr-only">{name}</span>
        </CardTitle>
        {summary && <CardDescription className="line-clamp-2 wrap-break-word" title={summary}>{summary}</CardDescription>}
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm text-secondary-text tabular-nums">
          <span>{userCount} {userCount === 1 ? 'user' : 'users'}</span>
          <span aria-hidden="true">·</span>
          <span>{taskCount} {taskCount === 1 ? 'task' : 'tasks'}</span>
        </p>
      </div>
    </>
  )

  return (
    <Card className="relative h-full min-w-0 p-0">
      {to ? (
        <Link to={to} className={cn(layout, 'transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring')}>
          {content}
        </Link>
      ) : <div className={layout}>{content}</div>}
      {editAction && <div className="absolute right-2 top-2">{editAction}</div>}
    </Card>
  )
}
