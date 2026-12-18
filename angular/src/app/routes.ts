import { Component, inject } from '@angular/core'
import { Router, RouterLink, type CanActivateFn, type Routes } from '@angular/router'
import { readSessionKind } from './session/session'
import { Shell } from './shell'

export const requireSession: CanActivateFn = () => readSessionKind() ? true : inject(Router).parseUrl('/login')

@Component({ imports: [RouterLink], template: '<h1>About this workspace</h1><p>Track tasks, teams and project progress in your browser.</p><a routerLink="/">Back to overview</a>' })
class About {}

@Component({ imports: [RouterLink], template: '<h1>Page not found</h1><a routerLink="/">Back to overview</a>' })
class NotFound {}

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('../features/login').then(m => m.Login) },
  { path: '', component: Shell, canActivate: [requireSession], canActivateChild: [requireSession], children: [
    { path: '', loadComponent: () => import('../features/overview/overview').then(m => m.Overview) },
    { path: 'projects', loadComponent: () => import('../features/directory/projects').then(m => m.Projects) },
    { path: 'projects/:projectId', loadComponent: () => import('../features/tasks/board').then(m => m.ProjectBoard) },
    { path: 'users', loadComponent: () => import('../features/directory/users').then(m => m.Users) },
    { path: 'settings', loadComponent: () => import('../features/settings').then(m => m.SettingsPage) },
    { path: 'about', component: About },
    { path: 'teams', redirectTo: 'projects', pathMatch: 'full' },
    { path: 'board', redirectTo: 'projects', pathMatch: 'full' },
    { path: '**', component: NotFound },
  ] },
]
