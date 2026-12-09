import { useMemo, useState } from 'react'
import { CircleCheck, FolderKanban, ListTodo, Timer } from 'lucide-react'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import { useAppSelector } from '@/shared/hooks/redux'
import { PageHeading } from '@/shared/components/PageHeading'
import { MetricCard } from '@/shared/components/MetricCard'
import { ProjectProgressCard } from './ProjectProgressCard'
import { ActivityCard } from './ActivityCard'
import { getOverviewDateRange, overviewPeriods, type OverviewPeriod } from './overviewDateRange'
import { selectOverviewStats } from './overview.selectors'

export function OverviewPage() {
  const isAdmin = isCurrentUserAdmin()
  const [period, setPeriod] = useState<OverviewPeriod>('thisYear')
  const range = useMemo(() => getOverviewDateRange(period), [period])
  const { projectCount, taskCount, inProgress, completed, topProjects } = useAppSelector(
    (state) => selectOverviewStats(state, range),
  )

  return (
    <section className="space-y-6">
      <PageHeading
        title="Overview"
        action={
          <select
            aria-label="Filter by task creation date"
            className="min-w-0 rounded-md border bg-background px-3 py-2 text-sm"
            value={period}
            onChange={(event) => {
              const next = overviewPeriods.find(({ value }) => value === event.target.value)
              if (next) setPeriod(next.value)
            }}
          >
            {overviewPeriods.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        }
      />
      <section aria-label="Project and task metrics" className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={FolderKanban} value={projectCount} label="Projects with tasks" />
        <MetricCard icon={ListTodo} value={taskCount} label="Total tasks" />
        <MetricCard icon={Timer} value={inProgress} label="In progress tasks" />
        <MetricCard icon={CircleCheck} value={completed} label="Completed tasks" />
      </section>
      <section aria-label={isAdmin ? 'Project progress and activity' : 'Project progress'} className={isAdmin ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : undefined}>
        <ProjectProgressCard projects={topProjects} />
        {isAdmin && <ActivityCard />}
      </section>
    </section>
  )
}

