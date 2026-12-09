import { isCurrentUserAdmin } from '@/app/session/currentUser'
import { useAppSelector } from '@/shared/hooks/redux'
import { TeamsSection } from '@/features/teams/components/TeamsSection'
import { DirectoryGrid } from '@/shared/components/DirectoryGrid'
import { EditDirectoryEntryDialog } from '@/shared/components/EditDirectoryEntryDialog'
import { PageHeading } from '@/shared/components/PageHeading'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { CreateProjectDialog } from './components/CreateProjectDialog'
import { useDeleteProjectMutation, useFetchAllProjectsQuery, useUpdateProjectMutation } from './state/projects.api'
import { selectAllProjects } from './state/projects.selectors'

export function ProjectsPage() {
  const isAdmin = isCurrentUserAdmin()
  const query = useFetchAllProjectsQuery()
  const projects = useAppSelector(selectAllProjects)
  const [updateProject] = useUpdateProjectMutation()
  const [deleteProject] = useDeleteProjectMutation()

  return (
    <section className="space-y-5 pb-6">
      <PageHeading title="Projects" />
      <QueryFeedback resource="projects" {...query} />
      <DirectoryGrid
        entries={query.data ? projects : []}
        label="Projects"
        createAction={<CreateProjectDialog />}
        getLink={(id) => `/projects/${encodeURIComponent(id)}`}
        renderEditAction={(project) => (
          <EditDirectoryEntryDialog
            area="project"
            entry={project}
            onSave={({ name, description, users, teams }) => updateProject({
              id: project.id,
              changes: { name, description, assignedUsers: users, assignedTeams: teams },
            }).unwrap()}
            onDelete={isAdmin ? () => deleteProject(project.id).unwrap() : undefined}
          />
        )}
      />
      <TeamsSection projectsReady={!!query.data} />
    </section>
  )
}
