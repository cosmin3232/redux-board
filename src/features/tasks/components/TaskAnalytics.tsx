import { CircleCheck, ListTodo, PieChart as ProgressIcon, Timer } from 'lucide-react'
import { Pie, PieChart } from 'recharts'
import { MetricCard } from '@/shared/components/MetricCard'
import { Card, CardContent, CardHeader } from '@/shared/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/shared/components/ui/chart'
import { useAppSelector } from '@/shared/hooks/redux'
import { selectStatusCounts, selectTasksForProject } from '../state/tasks.selectors'

export default function TaskAnalytics({ projectId }: { projectId: string }) {
  const total = useAppSelector((state) => selectTasksForProject(state, projectId).length)
  const counts = useAppSelector((state) => selectStatusCounts(state, projectId))
  const completed = counts.find(({ id }) => id === 'done')?.value ?? 0
  const inProgress = counts.find(({ id }) => id === 'progress')?.value ?? 0
  const inReview = counts.find(({ id }) => id === 'review')?.value ?? 0
  const todo = counts.find(({ id }) => id === 'todo')?.value ?? 0
  const completion = total === 0 ? 0 : Math.round(completed / total * 100)

  const chartConfig = {
    done: { label: 'Done', color: 'var(--success)' },
    progress: { label: inReview > 0 ? 'In progress / In review' : 'In progress', color: 'var(--chart-3)' },
    todo: { label: 'To do', color: 'var(--chart-1)' },
  } satisfies ChartConfig

  const distribution = [
    { status: 'done', value: completed, fill: 'var(--color-done)' },
    { status: 'progress', value: inProgress + inReview, fill: 'var(--color-progress)' },
    { status: 'todo', value: todo, fill: 'var(--color-todo)' },
  ] as const

  return (
    <div className="h-full min-h-0 min-w-0 space-y-4 overflow-auto p-1">
      <section aria-label="Task analytics metrics" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3">
        <MetricCard icon={ProgressIcon} label="Project progress" value={completion} suffix="%" />
        <MetricCard icon={ListTodo} label="Total tasks" value={total} />
        <MetricCard icon={CircleCheck} label="Completed tasks" value={completed} />
        <MetricCard icon={Timer} label="In progress tasks" value={inProgress} />
      </section>
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Task distribution</h2>
        </CardHeader>
        <CardContent>
          {total === 0 ? (
            <p className="text-muted-foreground">No tasks to chart yet.</p>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <ChartContainer config={chartConfig} className="h-56 w-full max-w-sm">
                <PieChart accessibilityLayer>
                  <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="status" hideLabel />} />
                  <Pie data={distribution.filter(({ value }) => value > 0)} dataKey="value" nameKey="status" outerRadius="85%" stroke="var(--card)" />
                </PieChart>
              </ChartContainer>
              <ul aria-label="Task distribution counts" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
                {distribution.map(({ status, value }) => (
                  <li key={status} className="flex items-center gap-2">
                    <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: chartConfig[status].color }} />
                    <span>{chartConfig[status].label}</span>
                    <span className="font-medium tabular-nums">{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
