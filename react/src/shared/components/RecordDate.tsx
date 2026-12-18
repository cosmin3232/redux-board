import { useMemo } from 'react'
import { useAppLocale } from '@/app/providers/settings'

export function RecordDate({ timestamp, showTime = false }: { timestamp: unknown; showTime?: boolean }) {
  const locale = useAppLocale()
  const formatter = useMemo(() => new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium', timeStyle: showTime ? 'medium' : undefined,
  }), [locale, showTime])
  const date = typeof timestamp === 'number' ? new Date(timestamp) : null
  if (!date || !Number.isFinite(date.getTime())) return <span className="text-muted-foreground">Unknown</span>
  return <time dateTime={date.toISOString()}>{formatter.format(date)}</time>
}
