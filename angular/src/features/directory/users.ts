import { Component, computed, inject, signal } from '@angular/core'
import { FormControl, ReactiveFormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop'
import { MatButtonModule } from '@angular/material/button'
import { MatInputModule } from '@angular/material/input'
import { MatPaginatorModule } from '@angular/material/paginator'
import { MatSortModule, type Sort } from '@angular/material/sort'
import { BoardUI } from '@/app/ui'
import { Settings } from '@/app/preferences'
import { UserEditor } from './user-editor'

@Component({ imports: [ReactiveFormsModule, MatInputModule, MatButtonModule, MatPaginatorModule, MatSortModule, UserEditor], template: `
<header class="heading"><h1>Users</h1><button mat-flat-button (click)="editing.set('new')">Add user</button></header>
@if (editing() === 'new') { <app-user-editor (closed)="editing.set(null)" /> }
<mat-form-field><mat-label>Search by name</mat-label><input matInput type="search" [formControl]="search"></mat-form-field>
<div class="table-wrap"><table matSort (matSortChange)="setSort($event)"><thead><tr>
  <th mat-sort-header="name">Name</th><th>Email</th><th>Role</th><th>Type</th><th>Teams</th><th>Projects</th><th mat-sort-header="tasks">Tasks</th><th>Description</th><th mat-sort-header="created">Created</th><th>Updated</th><th>Actions</th>
</tr></thead><tbody>
  @for (u of pageUsers(); track u.id) { <tr><td><strong>{{u.name}}</strong></td><td>{{u.email || '—'}}</td><td>{{u.title || '—'}}</td><td>{{u.type}}</td>
    <td>{{u.assignedTeams.length}}</td><td>{{u.assignedProjects.length}}</td><td>{{u.assignedTasks.length}}</td><td>{{u.description}}</td><td>{{settings.date(u.createdAt)}}</td>
    <td>{{settings.date(u.updatedAt)}}</td><td><button mat-button [attr.aria-label]="'Edit '+u.name" (click)="editing.set(u.id)">Edit</button></td></tr>
    @if (editing() === u.id) { <tr><td colspan="11"><app-user-editor [user]="u" (closed)="editing.set(null)" /></td></tr> }
  } @empty { <tr><td colspan="11">No matching users.</td></tr> }
</tbody></table></div>
<mat-paginator aria-label="User pages" [length]="filtered().length" [pageIndex]="pageIndex()" [pageSize]="size()" [pageSizeOptions]="[10,25,50]" (page)="page.set($event.pageIndex); size.set($event.pageSize); editing.set(null)" />` })
export class Users {
  readonly ui = inject(BoardUI)
  readonly settings = inject(Settings)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  readonly search = new FormControl(this.route.snapshot.queryParamMap.get('name') ?? '', { nonNullable: true })
  private readonly term = toSignal(this.search.valueChanges, { initialValue: this.search.value })
  readonly editing = signal<string | null>(null)
  readonly page = signal(0)
  readonly size = signal(10)
  readonly sort = signal<Sort>({active:'name',direction:''})
  readonly filtered = computed(() => {
    const term = this.term().trim().toLowerCase()
    const rows = this.ui.data().users.filter(u => u.name.toLowerCase().includes(term))
    const { active, direction } = this.sort()
    if (direction) rows.sort((a,b) => {
      const order = active === 'tasks' ? a.assignedTasks.length - b.assignedTasks.length :
        active === 'created' ? a.createdAt - b.createdAt : a.name.localeCompare(b.name)
      return direction === 'asc' ? order : -order
    })
    return rows
  })
  readonly pageIndex = computed(() => Math.min(this.page(), Math.max(0, Math.ceil(this.filtered().length / this.size()) - 1)))
  readonly pageUsers = computed(() => this.filtered().slice(this.pageIndex() * this.size(), (this.pageIndex() + 1) * this.size()))
  constructor() {
    this.search.valueChanges.pipe(takeUntilDestroyed()).subscribe(name => {
      this.page.set(0)
      void this.router.navigate([], { relativeTo: this.route, queryParams: { name: name || null }, queryParamsHandling: 'merge', replaceUrl: true })
    })
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const name = params.get('name') ?? ''
      if (this.search.value !== name) this.search.setValue(name)
    })
  }
  setSort(sort: Sort) { this.sort.set(sort); this.page.set(0) }
}
