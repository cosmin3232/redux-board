import { Component, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog'
import { MatButtonModule } from '@angular/material/button'
import { MatInputModule } from '@angular/material/input'
import { MatSelectModule } from '@angular/material/select'
import { SaveProject, SaveTeam } from '@/app/board.state'
import { isCurrentUserAdmin } from '@/app/session/currentUser'
import { BoardUI } from '@/app/ui'
import { getMembershipChanges } from '@/domain/membershipChanges'
import type { Project } from '@/domain/projects/project.types'
import type { Team } from '@/domain/teams/team.types'

export type DirectoryInput = { kind: 'project'; entry?: Project } | { kind: 'team'; entry?: Team }

@Component({ imports: [ReactiveFormsModule, MatDialogModule, MatInputModule, MatSelectModule, MatButtonModule], template: `
<h2 mat-dialog-title>{{data.entry ? 'Edit' : 'Add'}} {{data.kind}}</h2>
<form [formGroup]="form" (ngSubmit)="save()"><mat-dialog-content class="stack">
  <mat-form-field><mat-label>Name</mat-label><input matInput formControlName="name"><mat-error>Enter a name.</mat-error></mat-form-field>
  <mat-form-field><mat-label>Description</mat-label><textarea matInput formControlName="description"></textarea></mat-form-field>
  <mat-form-field><mat-label>{{data.kind === 'team' ? 'Direct members' : 'Members'}}</mat-label><mat-select multiple formControlName="users">
    @for (u of ui.data().users; track u.id) { <mat-option [value]="u.id">{{u.name}}</mat-option> }
  </mat-select></mat-form-field>
  @if (data.kind === 'project') { <mat-form-field><mat-label>Teams</mat-label><mat-select multiple formControlName="teams">
    @for (t of ui.data().teams; track t.id) { <mat-option [value]="t.id">{{t.name}}</mat-option> }
  </mat-select></mat-form-field> }
</mat-dialog-content><mat-dialog-actions>
  @if (admin && data.entry) { <button type="button" class="danger" mat-button [disabled]="pending()" (click)="remove()">Delete</button> }
  <button type="button" mat-button mat-dialog-close>Cancel</button><button mat-flat-button [disabled]="pending()">Save {{data.kind}}</button>
</mat-dialog-actions></form>` })
export class DirectoryEditor {
  readonly data = inject<DirectoryInput>(MAT_DIALOG_DATA)
  readonly ui = inject(BoardUI)
  private readonly ref = inject(MatDialogRef<DirectoryEditor>)
  readonly admin = isCurrentUserAdmin()
  readonly pending = signal(false)
  private readonly originalUsers = this.data.kind === 'project' ? this.data.entry?.assignedUsers ?? [] :
    this.ui.data().users.filter(u => this.data.entry && u.directTeamIds.includes(this.data.entry.id)).map(u => u.id)
  private readonly originalTeams = this.data.kind === 'project' ? this.data.entry?.assignedTeams ?? [] : []
  readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.data.entry?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    description: this.data.entry?.description ?? '', users: [this.originalUsers], teams: [this.originalTeams],
  })
  async save() {
    this.form.markAllAsTouched()
    if (this.form.invalid || this.pending()) return
    const { name, description, users, teams } = this.form.getRawValue()
    const members = getMembershipChanges(this.originalUsers, users)
    const id = this.data.entry?.id
    const action = this.data.kind === 'project' ? new SaveProject(id, {
      name, description, assignedUsers: members, assignedTeams: getMembershipChanges(this.originalTeams, teams),
    }) : new SaveTeam(id, { name, description, directUserIds: members })
    this.pending.set(true)
    if (await this.ui.run(action, 'Saved ' + name)) this.ref.close()
    this.pending.set(false)
  }
  async remove() {
    const entry = this.data.entry
    if (entry && await this.ui.remove(this.data.kind, entry.id, entry.name)) this.ref.close()
  }
}
