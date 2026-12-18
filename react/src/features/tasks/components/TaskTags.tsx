import { Badge } from '@/shared/components/ui/badge'
import { cn } from '@/shared/utils/cn'

export function TaskTags({ tags, compact = false }: { tags: string[]; compact?: boolean }) {
  if (!tags.length) return null
  const visible = compact ? tags.slice(0, 1) : tags
  return (
    <span className={cn('flex min-w-0 items-center gap-1', !compact && 'flex-wrap')} aria-label="Tags">
      {visible.map((tag, index) => (
        <Badge key={index} variant="outline" className={compact ? 'min-w-0' : 'h-auto max-w-full whitespace-normal break-all'}>
          <span className={compact ? 'truncate' : undefined} title={compact ? tag : undefined}>{tag}</span>
        </Badge>
      ))}
      {compact && tags.length > 1 && <span className="shrink-0 text-xs text-muted-foreground" aria-label={`${tags.length - 1} more tags`}>+{tags.length - 1}</span>}
    </span>
  )
}
