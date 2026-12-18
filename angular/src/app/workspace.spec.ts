import { TestBed } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { provideRouter, withComponentInputBinding, Router } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { provideStore, Store } from '@ngxs/store'
import { firstValueFrom } from 'rxjs'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from './routes'
import { AddTask, BoardState, DeleteRecord, EditTask, EditUser, MoveTask, SaveProject, SaveTeam, SetStatus } from './board.state'
import { db, historyTable, projectsTable, taskTable, usersTable } from '@/infrastructure/persistence/database'
import { readAccessToken, saveAccessToken, saveDemoAdminSession } from './session/session'
import { Login } from '@/features/login'
import { TaskEditor } from '@/features/tasks/task-editor'

describe('Angular project workspace', () => {
  beforeEach(async () => {
    localStorage.clear()
    await db.delete()
    await db.open()
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(), provideStore([BoardState]), provideRouter(routes, withComponentInputBinding()),
    ] })
  })

  afterEach(() => {
    TestBed.resetTestingModule()
    localStorage.clear()
  })

  it('guards deep links and signs in to the seeded board with the demo reactive form', async () => {
    const harness = await RouterTestingHarness.create()
    const login = await harness.navigateByUrl('/projects/project-1', Login)
    expect(TestBed.inject(Router).url).toBe('/login')
    expect(login.form.invalid).toBe(true)
    login.form.setValue({identifier:'admin', password:'admin'})
    await login.submit()
    expect(TestBed.inject(Router).url).toBe('/')
    const store = TestBed.inject(Store)
    await vi.waitFor(() => expect(store.selectSnapshot(BoardState.data).projects.length).toBeGreaterThan(0))
    await harness.navigateByUrl('/projects/project-1')
    harness.detectChanges()
    expect(harness.routeNativeElement?.textContent).toContain('Board project')
    expect(harness.routeNativeElement?.textContent).toContain('Analytics')
  })

  it('posts non-demo credentials through the API and saves the returned session', async () => {
    const login = TestBed.createComponent(Login).componentInstance
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true)
    login.form.setValue({identifier:' api-user ', password:'example'})
    const signingIn = login.submit()
    const request = TestBed.inject(HttpTestingController).expectOne('/api/auth/login')
    expect(request.request.body).toEqual({identifier:'api-user', password:'example'})
    request.flush({accessToken:'test-token'})
    await signingIn
    expect(readAccessToken()).toBe('test-token')
  })

  it('persists task edits through the form, reconciles project moves and logs activity', async () => {
    saveDemoAdminSession()
    const store = TestBed.inject(Store)
    const run = (action: object) => firstValueFrom(store.dispatch(action))
    await run(new AddTask({projectId:'project-1', title:'Release checklist', tags:['release']}))
    const task = (await taskTable.filter(t => t.title === 'Release checklist').first())!
    const fixture = TestBed.createComponent(TaskEditor)
    fixture.componentRef.setInput('projectId',task.projectId)
    fixture.componentRef.setInput('task',task)
    fixture.detectChanges()
    const editor = fixture.componentInstance
    editor.form.controls.title.setValue('Launch checklist')
    editor.form.controls.title.markAsDirty()
    editor.removeTag('release')
    await editor.save()
    await run(new SetStatus(task.id,'done'))
    await run(new MoveTask(task,'project-2'))
    db.close()
    await db.open()
    expect(await taskTable.get(task.id)).toMatchObject({title:'Launch checklist',tags:[],statusId:'done',projectId:'project-2'})
    expect((await projectsTable.get('project-1'))?.assignedTasks).not.toContain(task.id)
    expect((await projectsTable.get('project-2'))?.assignedTasks).toContain(task.id)
    expect((await historyTable.toArray()).map(h => h.action)).toContain('task.move-project')
  })

  it('reconciles membership changes and rolls back an invalid compound edit', async () => {
    const store = TestBed.inject(Store)
    const run = (action: object) => firstValueFrom(store.dispatch(action))
    const user = (await usersTable.toArray())[0]
    await run(new SaveTeam(undefined,{ name:'Release team', directUserIds:{addedIds:[user.id],removedIds:[]} }))
    const teamId = (await usersTable.get(user.id))!.directTeamIds.find(id => !user.directTeamIds.includes(id))!
    await run(new SaveProject(undefined,{name:'Release',assignedTeams:{addedIds:[teamId],removedIds:[]}}))
    const project = (await projectsTable.filter(p => p.name === 'Release').first())!
    await run(new EditUser(user.id,{assignedProjects:{addedIds:[project.id],removedIds:[]}}))
    expect((await projectsTable.get(project.id))?.assignedUsers).toContain(user.id)
    const task = (await taskTable.toArray())[0]
    await expect(run(new EditTask(task.id,{title:'Must roll back'},'missing-team'))).rejects.toThrow('Team not found')
    expect((await taskTable.get(task.id))?.title).toBe(task.title)
    saveAccessToken('api-token')
    await expect(run(new DeleteRecord('task',task.id))).rejects.toThrow('Administrator access')
    expect(await taskTable.get(task.id)).toBeDefined()
  })
})
