import { useFetchAllUsersQuery } from '@/features/users/state/users.api'
import { useFetchAllTasksQuery } from '@/features/tasks/state/tasks.api'
import { useFetchAllProjectsQuery } from '@/features/projects/state/projects.api'
import { selectProjectById } from '@/features/projects/state/projects.selectors'
import { OverviewPage } from '@/features/overview/OverviewPage'
import { Link, Navigate, Outlet, Route, Routes, useMatch, useOutlet, useOutletContext, useParams } from 'react-router'
import { Fragment, useState, useSyncExternalStore } from 'react'
import { useAppSettings, type AppSettings } from '@/app/providers/settings'
import { readSessionKind } from '@/app/session/session'
import { SidebarProvider, SidebarTrigger } from '@/shared/components/ui/sidebar'
import { AppSidebar } from '@/shared/components/Sidebar'
import { LoginPage } from '@/features/auth/LoginPage'
import { TasksPage } from '@/features/tasks/TasksPage'
import { UsersPage } from '@/features/users/UsersPage'
import { ProjectsPage } from '@/features/projects/ProjectsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { Button } from '@/shared/components/ui/button'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { PageHeading } from '@/shared/components/PageHeading'
import { useAppSelector } from '@/shared/hooks/redux'

function AboutPage() {

  return (
    <section className="max-w-2xl space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">About this workspace</h1>
      <p className="text-lg text-muted-foreground">View project statistics on Overview or open a project to browse its tasks.</p>
      <p className="text-muted-foreground">Add features in src/features, keep shared UI in src/shared/components, and register new routes in src/app/router/AppRouter.tsx.</p>
      <Button render={<Link to="/" />} nativeButton={false}>Back to Overview</Button>
    </section>
  )
}

function OverviewRoute() {
  const tasks = useFetchAllTasksQuery()
  const projects = useFetchAllProjectsQuery()
  if (!tasks.data) return <QueryFeedback resource="tasks" {...tasks} />
  if (!projects.data) return <QueryFeedback resource="projects" {...projects} />
  return <OverviewPage />
}

function ProjectBoardRoute() {
  const { projectId } = useParams()
  const tasks = useFetchAllTasksQuery()
  const users = useFetchAllUsersQuery()
  const projects = useFetchAllProjectsQuery()
  const project = useAppSelector((state) => projectId ? selectProjectById(state, projectId) : undefined)

  if (!projects.data) return <QueryFeedback resource="projects" {...projects} />
  if (!project) {
    return (
      <section className="space-y-5">
        <PageHeading title="Project not found" />
        <Button render={<Link to="/projects" />} nativeButton={false}>Back to Projects</Button>
      </section>
    )
  }
  if (!tasks.data) return <QueryFeedback resource="tasks" {...tasks} />
  return users.data ? <TasksPage key={project.id} project={project} /> : <QueryFeedback resource="users" {...users} />
}

function WorkspaceLayout() {
  const isProjectBoard = useMatch('/projects/:projectId')
  const { settings, saveSettings } = useAppSettings()
  const [sidebarOpen, setSidebarOpen] = useState(settings.sidebarExpanded)

  function savePreferences(next: AppSettings) {
    saveSettings(next)
    if (next.sidebarExpanded !== settings.sidebarExpanded) setSidebarOpen(next.sidebarExpanded)
  }

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <AppSidebar />
      <main className={isProjectBoard ? 'flex h-screen h-dvh min-w-0 flex-1 flex-col overflow-hidden px-6' : 'min-w-0 flex-1 px-6'}>
        <SidebarTrigger className="shrink-0 m-2" />
        <Outlet context={savePreferences} />
      </main>
    </SidebarProvider>
  )
}

function SettingsRoute() {
  const { settings } = useAppSettings()
  const savePreferences = useOutletContext<(next: AppSettings) => void>()
  return <SettingsPage settings={settings} onSave={savePreferences} />
}

function subscribeToStorage(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function RequireSession() {
  const outlet = useOutlet()
  const session = useSyncExternalStore(subscribeToStorage, readSessionKind, readSessionKind)

  return session ? <Fragment key={session}>{outlet}</Fragment> : <Navigate to="/login" replace />
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireSession />}>
        <Route element={<WorkspaceLayout />}>
          <Route index element={<OverviewRoute />} />
          <Route path="/board" element={<Navigate to="/projects" replace />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/settings" element={<SettingsRoute />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectBoardRoute />} />
          <Route path="/teams" element={<Navigate to="/projects" replace />} />
          <Route path="*" element={<div className="space-y-5"><h1 className="text-3xl font-semibold">Page not found</h1><Button render={<Link to="/" />} nativeButton={false}>Return home</Button></div>} />
        </Route>
      </Route>
    </Routes>
  )
}










