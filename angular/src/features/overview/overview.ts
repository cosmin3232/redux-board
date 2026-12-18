import { Component, computed, inject } from '@angular/core'
import { FormControl, ReactiveFormsModule } from '@angular/forms'
import { toSignal } from '@angular/core/rxjs-interop'
import { RouterLink } from '@angular/router'
import { MatSelectModule } from '@angular/material/select'
import { MatProgressBarModule } from '@angular/material/progress-bar'
import { BoardUI } from '@/app/ui'
import { Settings } from '@/app/preferences'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import { getLocalUserId } from '@/infrastructure/persistence/localUserId'
import { getOverviewDateRange, overviewPeriods, type OverviewPeriod } from './overviewDateRange'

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

@Component({ imports: [ReactiveFormsModule, RouterLink, MatSelectModule, MatProgressBarModule], template: `
<header class="heading"><h1>Overview</h1><mat-form-field subscriptSizing="dynamic"><mat-label>Task creation date</mat-label><mat-select [formControl]="period">
  @for (p of periods; track p.value) { <mat-option [value]="p.value">{{p.label}}</mat-option> }
</mat-select></mat-form-field></header>
<div class="metrics">
  @for (metric of stats().metrics; track metric.label) {
    <article class="panel metric"><span>{{metric.label}}</span><strong>{{metric.value}}</strong></article>
  }
</div>
<div class="overview-grid"><section class="panel"><h2>Project progress</h2>
  @for (project of stats().projects; track project.id) {
    <div class="progress-row"><div class="row"><a [routerLink]="['/projects',project.id]">{{project.name}}</a><small>{{project.done}} / {{project.total}}</small></div>
    <mat-progress-bar [attr.aria-label]="project.name" [value]="100 * project.done / project.total" /></div>
  } @empty { <p>No tasks in this period.</p> }
</section>
@if (admin) { <section class="panel"><h2>Activity</h2><ol class="activity">
  @for (entry of ui.data().history; track entry.id) { <li><strong>{{labels.get(entry.action) ?? entry.action}}</strong>
    <small>{{entry.userId === localId ? 'You' : entry.userId}} · {{settings.date(entry.timestamp, true)}}</small></li> } @empty { <li>No activity recorded yet.</li> }
</ol></section> }</div>` })
export class Overview {
  readonly ui = inject(BoardUI)
  readonly settings = inject(Settings)
  readonly periods = overviewPeriods
  readonly admin = isCurrentUserAdmin()
  readonly localId = getLocalUserId()
  readonly labels = actionLabels
  readonly period = new FormControl<OverviewPeriod>('thisYear', { nonNullable: true })
  private readonly selected = toSignal(this.period.valueChanges, { initialValue: this.period.value })
  readonly stats = computed(() => {
    const { start, end } = getOverviewDateRange(this.selected())
    const { tasks, projects } = this.ui.data()
    const counts = new Map<string, { total: number; done: number }>()
    let total = 0, progress = 0, done = 0
    for (const task of tasks) {
      if (task.createdAt < start || task.createdAt >= end) continue
      const count = counts.get(task.projectId) ?? { total: 0, done: 0 }
      total++
      count.total++
      if (task.statusId === 'done') { done++; count.done++ }
      if (task.statusId === 'progress') progress++
      counts.set(task.projectId, count)
    }
    const ranked = projects.flatMap(({ id, name }) => {
      const count = counts.get(id)
      return count ? [{ id, name, ...count }] : []
    }).sort((a,b) => b.total - a.total || a.name.localeCompare(b.name))
    return { projects: ranked.slice(0,4), metrics: [
      { label: 'Projects with tasks', value: ranked.length }, { label: 'Total tasks', value: total },
      { label: 'In progress tasks', value: progress }, { label: 'Completed tasks', value: done },
    ] }
  })
}
