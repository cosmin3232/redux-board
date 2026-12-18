import { useEffect, useMemo, useReducer, useState } from 'react'
import { liveQuery } from 'dexie'
import { History } from 'lucide-react'
import { useAppLocale } from '@/app/providers/settings'
import type { HistoryEntry } from '@/domain/history/history.types'
import { historyService } from '@/infrastructure/api/historyService'
import { getLocalUserId } from '@/infrastructure/persistence/localUserId'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { Card, CardContent, CardHeader } from '@/shared/components/ui/card'

const actionLabels = new Map([
  ['task.add', 'Added a task'],
  ['task.update', 'Edited a task'],
  ['task.copy', 'Copied a task'],
  ['task.delete', 'Deleted a task'],
  ['task.move-status', 'Changed a task’s status'],
  ['task.move-project', 'Moved tasks between projects'],
  ['task.assign-team', 'Assigned a task to a team'],
  ['task.unassign-team', 'Unassigned a task from a team'],
  ['task.assign-user', 'Assigned a task to a user'],
  ['task.unassign-user', 'Unassigned a task from a user'],
  ['project.add', 'Added a project'],
  ['project.update', 'Edited a project'],
  ['project.delete', 'Deleted a project'],
  ['project.assign-team', 'Added a team to a project'],
  ['project.unassign-team', 'Removed a team from a project'],
  ['project.assign-user', 'Added a user to a project'],
  ['project.unassign-user', 'Removed a user from a project'],
  ['team.add', 'Added a team'],
  ['team.update', 'Edited a team'],
  ['team.delete', 'Deleted a team'],
  ['team.assign-user', 'Added a user to a team'],
  ['team.unassign-user', 'Removed a user from a team'],
  ['user.add', 'Added a user'],
  ['user.update', 'Edited a user'],
  ['user.delete', 'Deleted a user'],
  ['settings.update', 'Saved settings'],
])

type ActivityState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; entries: HistoryEntry[]; localUserId: string }

export function ActivityCard() {
  const [activity, setActivity] = useState<ActivityState>({ status: 'loading' })
  const [attempt, retry] = useReducer((previous: number) => previous + 1, 0)
  const locale = useAppLocale()
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }), [locale])

  useEffect(() => {
    const subscription = liveQuery(() => historyService.get()).subscribe({
      next: (entries) => setActivity({ status: 'ready', entries, localUserId: getLocalUserId() }),
      error: () => setActivity({ status: 'error' }),
    })
    return () => subscription.unsubscribe()
  }, [attempt])

  function retryHistory() {
    setActivity({ status: 'loading' })
    retry()
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-semibold">Activity</h2>
      </CardHeader>
      <CardContent>
        {activity.status !== 'ready' ? (
          <QueryFeedback resource="activity" isLoading={activity.status === 'loading'} isError={activity.status === 'error'} refetch={retryHistory} />
        ) : activity.entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
        ) : (
          <div className="max-h-80 overflow-y-auto" role="region" aria-label="Recent activity" tabIndex={0}>
            <ol className="divide-y divide-border">
              {activity.entries.map(({ id, userId, action, timestamp }) => {
                const date = new Date(timestamp)
                return (
                  <li key={id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                      <History className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="wrap-break-word">{actionLabels.get(action) ?? action}</p>
                      <p className="wrap-break-word text-xs text-muted-foreground">
                        {userId === activity.localUserId ? 'You' : userId}
                        {' · '}
                        <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
