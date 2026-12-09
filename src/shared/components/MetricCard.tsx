import type { LucideIcon } from 'lucide-react'
import { useAppLocale } from '@/app/providers/settings'
import { Card, CardContent } from '@/shared/components/ui/card'

interface MetricCardProps {
  icon: LucideIcon
  value: number
  label: string
  suffix?: string
}

export function MetricCard({ icon: Icon, value, label, suffix }: MetricCardProps) {
  const locale = useAppLocale()
  return (
    <Card>
      <CardContent className="flex items-center gap-3 sm:gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary-subtle text-primary sm:size-14">
          <Icon className="size-7 sm:size-8" aria-hidden="true" />
        </div>
        <dl className="min-w-0">
          <div className="flex flex-col-reverse gap-1">
            <dt className="text-sm text-secondary-text">{label}</dt>
            <dd className="text-3xl font-semibold tabular-nums">{value.toLocaleString(locale)}{suffix}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}
