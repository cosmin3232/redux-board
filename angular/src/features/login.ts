import { Component, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { HttpClient, HttpErrorResponse } from '@angular/common/http'
import { Router } from '@angular/router'
import { MatButtonModule } from '@angular/material/button'
import { MatCardModule } from '@angular/material/card'
import { MatInputModule } from '@angular/material/input'
import { firstValueFrom } from 'rxjs'
import { saveAccessToken, saveDemoAdminSession } from '@/app/session/session'
import { environment } from '@/environment'

@Component({ imports: [ReactiveFormsModule, MatCardModule, MatButtonModule, MatInputModule], template: `
<main class="login"><mat-card appearance="outlined"><div class="brand"><span aria-hidden="true">✓</span> Project Board</div>
  <h1>Sign in</h1>
  <form [formGroup]="form" (ngSubmit)="submit()" class="stack">
    <mat-form-field><mat-label>Username or email</mat-label><input matInput formControlName="identifier" autocomplete="username"><mat-error>Enter your username or email.</mat-error></mat-form-field>
    <mat-form-field><mat-label>Password</mat-label><input matInput type="password" formControlName="password" autocomplete="current-password"><mat-error>Enter your password.</mat-error></mat-form-field>
    @if (error()) { <p role="alert">{{error()}}</p> }
    <button mat-flat-button [disabled]="pending()">Sign in</button>
    <p class="muted">For the demo, enter <strong>admin</strong> in both fields.</p>
  </form>
</mat-card></main>` })
export class Login {
  private readonly http = inject(HttpClient)
  private readonly router = inject(Router)
  readonly pending = signal(false)
  readonly error = signal('')
  readonly form = inject(FormBuilder).nonNullable.group({ identifier: ['', [Validators.required, Validators.pattern(/\S/)]], password: ['', Validators.required] })
  async submit() {
    this.form.markAllAsTouched()
    if (this.form.invalid || this.pending()) return
    this.pending.set(true)
    this.error.set('')
    const { identifier, password } = this.form.getRawValue()
    try {
      if (identifier.trim() === 'admin' && password === 'admin') saveDemoAdminSession()
      else {
        const response = await firstValueFrom(this.http.post<{ accessToken?: unknown }>(
          environment.apiBaseUrl.replace(/\/$/, '') + '/auth/login', { identifier: identifier.trim(), password }, { redirect: 'error' }))
        if (typeof response?.accessToken !== 'string' || !/^[A-Za-z0-9._~+/-]+=*$/.test(response.accessToken)) throw new Error('Invalid sign-in response.')
        saveAccessToken(response.accessToken)
      }
      await this.router.navigateByUrl('/', { replaceUrl: true })
    } catch (error) {
      this.error.set(error instanceof HttpErrorResponse && error.status === 401 ? 'Incorrect username or password.' : 'Could not sign in. Check your connection and try again.')
    } finally { this.pending.set(false) }
  }
}
