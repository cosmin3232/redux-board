import { Component, inject, input, output, signal, type OnInit } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { MatInputModule } from '@angular/material/input'
import { MatSelectModule } from '@angular/material/select'
import { MatButtonModule } from '@angular/material/button'
import { BoardUI } from '@/app/ui'
import { AddUser, EditUser } from '@/app/board.state'
import type { UserChanges } from '@/domain/users/user.commands'
import { getMembershipChanges } from '@/domain/membershipChanges'
import type { User, UserRole, UserType } from '@/domain/users/user.types'

@Component({ selector: 'app-user-editor', imports: [ReactiveFormsModule, MatInputModule, MatSelectModule, MatButtonModule], template: `
<form class="panel" [formGroup]="form" (ngSubmit)="save()">
  <h2>{{user() ? 'Edit user' : 'Add user'}}</h2><div class="form-grid">
    <mat-form-field><mat-label>Name</mat-label><input matInput formControlName="name"><mat-error>Enter a name.</mat-error></mat-form-field>
    <mat-form-field><mat-label>Email</mat-label><input matInput type="email" formControlName="email"><mat-error>Enter a valid email address.</mat-error></mat-form-field>
    <mat-form-field><mat-label>Profile image URL</mat-label><input matInput formControlName="imgSrc"></mat-form-field>
    <mat-form-field><mat-label>Role</mat-label><mat-select formControlName="title"><mat-option value="">No role</mat-option>
      @for (role of roles; track role) { <mat-option [value]="role">{{role}}</mat-option> }</mat-select></mat-form-field>
    <mat-form-field><mat-label>Type</mat-label><mat-select formControlName="type"><mat-option value="user">User</mat-option><mat-option value="admin">Admin</mat-option></mat-select></mat-form-field>
    <mat-form-field><mat-label>Direct teams</mat-label><mat-select multiple formControlName="teams">
      @for (team of ui.data().teams; track team.id) { <mat-option [value]="team.id">{{team.name}}</mat-option> }</mat-select></mat-form-field>
    <mat-form-field><mat-label>Projects</mat-label><mat-select multiple formControlName="projects">
      @for (p of ui.data().projects; track p.id) { <mat-option [value]="p.id">{{p.name}}</mat-option> }</mat-select></mat-form-field>
    <mat-form-field><mat-label>Description</mat-label><textarea matInput formControlName="description"></textarea></mat-form-field>
  </div><div class="actions"><button type="button" mat-button (click)="closed.emit()">Cancel</button><button mat-flat-button [disabled]="pending()">Save user</button></div>
</form>` })
export class UserEditor implements OnInit {
  readonly user = input<User>()
  readonly closed = output<void>()
  readonly ui = inject(BoardUI)
  readonly roles: UserRole[] = ['qa','engineer','product','lead']
  readonly pending = signal(false)
  private readonly fb = inject(FormBuilder).nonNullable
  private original?: User
  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]], email: ['', Validators.email], description: '', imgSrc: '',
    title: this.fb.control<UserRole | ''>(''), type: this.fb.control<UserType>('user'),
    teams: this.fb.control<string[]>([]), projects: this.fb.control<string[]>([]),
  })
  ngOnInit() {
    this.original = this.user()
    const user = this.original
    if (user) this.form.patchValue({ ...user, title: user.title ?? '', description: user.description ?? '', teams: user.directTeamIds, projects: user.assignedProjects })
  }
  async save() {
    this.form.markAllAsTouched()
    if (this.form.invalid || this.pending()) return
    const { projects, teams, title, ...profile } = this.form.getRawValue()
    this.pending.set(true)
    let action: AddUser | EditUser
    if (this.original) {
      const changes: UserChanges = {
        directTeamIds: getMembershipChanges(this.original.directTeamIds, teams),
        assignedProjects: getMembershipChanges(this.original.assignedProjects, projects),
      }
      for (const key of ['name', 'email', 'description', 'imgSrc'] as const) {
        if (this.form.controls[key].dirty) changes[key] = profile[key]
      }
      if (this.form.controls.type.dirty) changes.type = profile.type
      if (this.form.controls.title.dirty) changes.title = title || null
      action = new EditUser(this.original.id, changes)
    } else {
      action = new AddUser({ ...profile, title: title || undefined, directTeamIds: teams }, projects)
    }
    const saved = await this.ui.run(action, 'Saved ' + profile.name)
    this.pending.set(false)
    if (saved) this.closed.emit()
  }
}
