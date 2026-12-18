import { Component, inject } from '@angular/core'
import { RouterLink } from '@angular/router'
import { MatButtonModule } from '@angular/material/button'
import { MatDialog } from '@angular/material/dialog'
import { BoardUI } from '@/app/ui'
import { DirectoryEditor, type DirectoryInput } from './directory-editor'

@Component({ imports: [RouterLink, MatButtonModule], template: `
<header class="heading"><h1>Projects</h1><button mat-flat-button (click)="open({kind:'project'})">Add project</button></header>
<div class="cards">
  @for (p of ui.data().projects; track p.id) { <article class="panel project">
    <h2><a [routerLink]="['/projects',p.id]">{{p.name}}</a></h2>
    <p>{{p.description}}</p><div class="row"><small>{{p.assignedTasks.length}} tasks · {{p.assignedUsers.length}} members</small>
    <button mat-button [attr.aria-label]="'Edit '+p.name" (click)="open({kind:'project', entry:p})">Edit</button></div></article>
  } @empty { <p>No projects yet.</p> }
</div>
<header class="heading"><h2>Teams</h2><button mat-stroked-button (click)="open({kind:'team'})">Add team</button></header>
<section class="panel">
  @for (team of ui.data().teams; track team.id) { <article class="list-row"><div><strong>{{team.name}}</strong><small>{{team.description}}</small>
    <div class="tags">@for (p of ui.data().projects; track p.id) { @if (team.assignedProjects.includes(p.id)) { <a [routerLink]="['/projects',p.id]">{{p.name}}</a> } }</div>
    <small>@for (u of ui.data().users; track u.id) { @if (team.assignedUsers.includes(u.id)) { <span class="member">{{u.name}}</span> } }</small></div>
    <button mat-button [attr.aria-label]="'Edit '+team.name" (click)="open({kind:'team',entry:team})">Edit</button></article>
  } @empty { <p>No teams yet.</p> }
</section>` })
export class Projects {
  readonly ui = inject(BoardUI)
  private readonly dialog = inject(MatDialog)
  open(data: DirectoryInput) { this.dialog.open(DirectoryEditor, { data, width: '34rem' }) }
}
