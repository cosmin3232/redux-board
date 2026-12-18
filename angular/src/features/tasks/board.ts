import { Component, computed, inject, input, linkedSignal } from '@angular/core'
import { RouterLink } from '@angular/router'
import { CdkDrag, CdkDropList, CdkDropListGroup, type CdkDragDrop } from '@angular/cdk/drag-drop'
import { MatButtonModule } from '@angular/material/button'
import { MatMenuModule } from '@angular/material/menu'
import { MatTabsModule } from '@angular/material/tabs'
import { MatProgressBarModule } from '@angular/material/progress-bar'
import { BoardUI } from '@/app/ui'
import { CopyTask, MoveTask, SetStatus } from '@/app/board.state'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import { taskStatuses, statusNames } from '@/domain/tasks/taskStatus'
import type { Task, TaskStatus } from '@/domain/tasks/task.types'
import { TaskEditor } from './task-editor'

@Component({ imports: [RouterLink, MatButtonModule, MatMenuModule, MatTabsModule, MatProgressBarModule, CdkDrag, CdkDropList, CdkDropListGroup, TaskEditor], templateUrl: './board.html' })
export class ProjectBoard {
  readonly projectId = input.required<string>()
  readonly ui = inject(BoardUI)
  readonly admin = isCurrentUserAdmin()
  readonly names = statusNames
  readonly project = computed(() => this.ui.data().projects.find(p => p.id === this.projectId()))
  readonly tasks = computed(() => this.ui.data().tasks.filter(t => t.projectId === this.projectId()))
  readonly usersById = computed(() => new Map(this.ui.data().users.map(user => [user.id, user])))
  readonly columns = computed(() => taskStatuses.map(status => ({ status, tasks: this.tasks().filter(t => t.statusId === status) })))
  readonly selection = linkedSignal<string, string | null>({ source: this.projectId, computation: () => null })
  readonly selected = computed(() => this.tasks().filter(t => t.id === this.selection()))
  readonly members = computed(() => this.ui.data().users.filter(u => this.project()?.assignedUsers.includes(u.id)).map(u => u.name).join(', '))
  readonly counts = computed(() => {
    const total = this.tasks().length
    const done = this.tasks().filter(t => t.statusId === 'done').length
    const progress = this.tasks().filter(t => t.statusId === 'progress').length
    return [{ label: 'Project progress', value: (total ? Math.round(100*done/total) : 0)+'%' },
      { label: 'Total tasks', value: total }, { label: 'Completed tasks', value: done }, { label: 'In progress tasks', value: progress }]
  })
  drop(event: CdkDragDrop<TaskStatus, TaskStatus, Task>) {
    if (event.previousContainer !== event.container)
      void this.ui.run(new SetStatus(event.item.data.id, event.container.data), 'Task status updated')
  }
  copy(task: Task) { return this.ui.run(new CopyTask(task.id), 'Task copied') }
  move(task: Task, project: string) { return this.ui.run(new MoveTask(task, project), 'Task moved') }
}
