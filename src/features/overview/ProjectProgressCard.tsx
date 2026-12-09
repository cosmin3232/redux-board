import { Card, CardContent, CardDescription, CardHeader } from '@/shared/components/ui/card'
import type { ProjectProgress } from './overview.selectors'

export function ProjectProgressCard({ projects }: { projects: ProjectProgress[] }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-semibold">Project Progress</h2>
        <CardDescription>Completion for tasks created in the selected period.</CardDescription>
      </CardHeader>
      <CardContent>
        {projects.length === 0 ? (
          <p className="text-muted-foreground">No projects have tasks in this date range.</p>
        ) : (
          <ul className="space-y-4">
            {projects.map(({ id, name, total, completed }) => {
              const percent = total === 0 ? 0 : Math.round(completed / total * 100)
              return (
                <li key={id} className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0 wrap-break-word font-medium">{name}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{completed} / {total} done</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <progress
                      aria-label={`Task completion for ${name}`}
                      value={percent}
                      max={100}
                      className="h-2 min-w-0 flex-1 appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
                    />
                    <span className="w-10 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{percent}%</span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
