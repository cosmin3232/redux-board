import { Component, computed, inject, input, output, signal, type OnInit } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { MatInputModule } from '@angular/material/input'
import { MatSelectModule } from '@angular/material/select'
import { MatButtonModule } from '@angular/material/button'
import { MatChipsModule } from '@angular/material/chips'
import { BoardUI } from '@/app/ui'
import { AddTask, EditTask } from '@/app/board.state'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import { cardTypes } from '@/domain/tasks/cardTypes'
import { statusNames, taskStatuses } from '@/domain/tasks/taskStatus'
import type { Task, Priority, TaskStatus } from '@/domain/tasks/task.types'
import type { TaskChanges } from '@/infrastructure/api/taskService'

function localDay(timestamp: number) {
  const d = new Date(timestamp)
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
}

@Component({ selector: 'app-task-editor', imports: [ReactiveFormsModule, MatButtonModule, MatInputModule, MatSelectModule, MatChipsModule], templateUrl: './task-editor.html' })
export class TaskEditor implements OnInit {
  readonly ui = inject(BoardUI)
  readonly task = input<Task>()
  readonly projectId = input.required<string>()
  readonly closed = output<void>()
  readonly selectTask = output<string>()
  readonly admin = isCurrentUserAdmin()
  readonly statuses = taskStatuses
  readonly names = statusNames
  readonly types = cardTypes
  readonly tags = signal<string[]>([])
  readonly pending = signal(false)
  readonly children = computed(() => this.ui.data().tasks.filter(t => t.parentId === this.task()?.id && this.task()))
  private readonly fb = inject(FormBuilder).nonNullable
  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.pattern(/\S/)]], description: '', priority: this.fb.control<Priority>('medium'),
    label: 'story', taskOwner: '', teamId: '', statusId: this.fb.control<TaskStatus>('todo'),
    created: [localDay(Date.now()), Validators.required], tagDraft: '',
  })
  ngOnInit() {
    const t = this.task()
    if (!t) return
    this.form.patchValue({ ...t, taskOwner: t.taskOwner ?? '', teamId: t.teamId ?? '', created: localDay(t.createdAt) })
    this.originalTags = [...t.tags]
    this.tags.set([...t.tags])
  }
  addTag() {
    const control = this.form.controls.tagDraft
    const tag = control.value.trim()
    if (tag && !this.tags().includes(tag)) this.tags.update(tags => [...tags, tag])
    control.setValue('')
  }
  removeTag(tag: string) { this.tags.update(tags => tags.filter(t => t !== tag)) }

  async save() {
    this.form.markAllAsTouched()
    if (this.form.invalid || this.pending()) return
    this.addTag()
    const { created, tagDraft, ...values } = this.form.getRawValue()
    const fields = { ...values, taskOwner: values.taskOwner || null, teamId: values.teamId || null, tags: this.tags() }
    const task = this.task()
    let action: AddTask | EditTask
    if (task) {
      const changes: TaskChanges = {}
      const controls = this.form.controls
      if (controls.title.dirty) changes.title = fields.title
      if (controls.description.dirty) changes.description = fields.description
      if (controls.label.dirty) changes.label = fields.label
      if (controls.priority.dirty) changes.priority = fields.priority
      if (controls.taskOwner.dirty) changes.taskOwner = fields.taskOwner
      if (controls.statusId.dirty) changes.statusId = fields.statusId
      if (controls.created.dirty) {
        const [year, month, day] = created.split('-').map(Number)
        changes.createdAt = new Date(task.createdAt).setFullYear(year, month - 1, day)
      }
      if (this.tagsEdited) changes.tags = fields.tags
      action = new EditTask(task.id, changes, controls.teamId.dirty ? fields.teamId : undefined)
    } else action = new AddTask({ ...fields, projectId: this.projectId() })
    this.pending.set(true)
    if (await this.ui.run(action, task ? 'Task updated' : 'Task created')) this.closed.emit()
    this.pending.set(false)
  }
  private get tagsEdited() {
    const base = this.originalTags
    return base.length !== this.tags().length || this.tags().some((tag,i) => tag !== base[i])
  }
  private originalTags: string[] = []
  async remove() {
    const task = this.task()
    if (task && await this.ui.remove('task', task.id, task.title)) this.closed.emit()
  }
}
