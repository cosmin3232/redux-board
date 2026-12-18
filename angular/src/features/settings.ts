import { Component, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule } from '@angular/forms'
import { MatButtonModule } from '@angular/material/button'
import { MatSelectModule } from '@angular/material/select'
import { MatCheckboxModule } from '@angular/material/checkbox'
import { Settings } from '@/app/preferences'

@Component({ imports: [ReactiveFormsModule, MatSelectModule, MatCheckboxModule, MatButtonModule], template: `
<h1>Settings</h1>
<form class="panel stack narrow" [formGroup]="form" (ngSubmit)="save()">
  <mat-form-field><mat-label>Theme</mat-label><mat-select formControlName="theme"><mat-option value="dark">Dark</mat-option><mat-option value="light">Light</mat-option></mat-select></mat-form-field>
  <mat-form-field><mat-label>Date language</mat-label><mat-select formControlName="language"><mat-option value="browser">Browser default</mat-option><mat-option value="en">English</mat-option><mat-option value="ro">Română</mat-option></mat-select></mat-form-field>
  <mat-checkbox formControlName="sidebarExpanded">Expand sidebar by default</mat-checkbox>
  <button mat-flat-button [disabled]="pending()">Save settings</button><span role="status">{{message()}}</span>
</form>` })
export class SettingsPage {
  private readonly settings = inject(Settings)
  readonly form = inject(FormBuilder).nonNullable.group(this.settings.values())
  readonly message = signal('')
  readonly pending = signal(false)
  async save() {
    if (this.pending()) return
    this.pending.set(true)
    try { await this.settings.save(this.form.getRawValue()); this.message.set('Settings saved.') }
    catch { this.message.set('Could not save settings or record activity.') }
    finally { this.pending.set(false) }
  }
}
