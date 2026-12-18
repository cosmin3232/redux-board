import { Component, DestroyRef, HostListener, inject, signal } from '@angular/core'
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router'
import { BreakpointObserver } from '@angular/cdk/layout'
import { toSignal } from '@angular/core/rxjs-interop'
import { MatSidenavModule } from '@angular/material/sidenav'
import { MatListModule } from '@angular/material/list'
import { MatButtonModule } from '@angular/material/button'
import { Store } from '@ngxs/store'
import { BoardLoaded, BoardState, watchBoard } from './board.state'
import { Settings } from './preferences'
import { readSessionKind } from './session/session'

@Component({ imports: [RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatListModule, MatButtonModule], template: `
  <mat-sidenav-container>
    <mat-sidenav [mode]="mobile()?.matches ? 'over' : 'side'" [opened]="mobile()?.matches ? mobileOpen() : settings.expanded()"
      (closedStart)="mobileOpen.set(false)">
      <a class="brand" routerLink="/" (click)="mobileOpen.set(false)"><span aria-hidden="true">✓</span> Project Board</a>
      <mat-nav-list aria-label="Workspace navigation" (click)="mobileOpen.set(false)">
        @for (link of links; track link.path) {
          <a mat-list-item [routerLink]="link.path" routerLinkActive="active" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{exact:true}">{{ link.name }}</a>
        }
        <h3 mat-subheader>Projects</h3>
        @for (project of board().projects; track project.id) {
          <a mat-list-item [routerLink]="['/projects',project.id]" routerLinkActive="active" ariaCurrentWhenActive="page">{{ project.name }}</a>
        }
      </mat-nav-list>
      <mat-nav-list aria-label="Information" (click)="mobileOpen.set(false)">
        <a mat-list-item routerLink="/settings" routerLinkActive="active">Settings</a>
        <a mat-list-item routerLink="/about" routerLinkActive="active">About</a>
      </mat-nav-list>
    </mat-sidenav>
    <mat-sidenav-content><main class="workspace">
      <button mat-button aria-label="Toggle navigation" (click)="toggle()">☰ Menu</button>
      @if (error()) { <p role="alert">{{error()}}</p><button mat-button (click)="load()">Retry</button> }
      @else if (ready()) { <router-outlet /> } @else { <p role="status">Loading workspace…</p> }
    </main></mat-sidenav-content>
  </mat-sidenav-container>` })
export class Shell {
  private readonly store = inject(Store)
  private readonly router = inject(Router)
  readonly settings = inject(Settings)
  readonly board = this.store.selectSignal(BoardState.data)
  readonly mobile = toSignal(inject(BreakpointObserver).observe('(max-width: 760px)'))
  readonly mobileOpen = signal(false)
  readonly ready = signal(false)
  readonly error = signal('')
  readonly links = [{ path: '/', name: 'Overview' }, { path: '/projects', name: 'Projects' }, { path: '/users', name: 'Users' }]
  private subscription?: { unsubscribe(): void }
  constructor() {
    this.load()
    inject(DestroyRef).onDestroy(() => this.subscription?.unsubscribe())
  }
  load() {
    this.subscription?.unsubscribe()
    this.error.set('')
    this.subscription = watchBoard().subscribe({
      next: board => { this.store.dispatch(new BoardLoaded(board)); this.ready.set(true) },
      error: () => this.error.set('Could not read the workspace. Check that browser storage is available and retry.'),
    })
  }
  @HostListener('window:storage', ['$event']) sessionChanged(event: StorageEvent) {
    if (event.key && event.key !== 'state-management-board:access-token') return
    if (!readSessionKind()) void this.router.navigateByUrl('/login')
    else window.location.reload()
  }
  toggle() {
    if (this.mobile()?.matches) this.mobileOpen.update(open => !open)
    else this.settings.expanded.update(open => !open)
  }
}
