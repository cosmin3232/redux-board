import { boardApi, boardMutation, boardQuery } from '@/infrastructure/api/boardApi'
import { userProjectService } from '@/infrastructure/api/userProjectService'
import type { AssignUsersToProjectInput, UserProjectAssignmentResult } from '@/domain/users/user-project.commands'
import { projectTeamService } from '@/infrastructure/api/projectTeamService'
import type { AssignTeamsToProjectInput, ProjectTeamAssignmentResult } from '@/domain/projects/project-team.commands'
import { projectsService } from '@/infrastructure/api/projectsService'
import { projectTaskService } from '@/infrastructure/api/projectTaskService'
import type { AssignTasksToProjectInput, UnassignTasksFromProjectInput, ProjectTaskAssignmentResult } from '@/domain/projects/project-task.commands'
import { boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { projectsTable } from '@/infrastructure/persistence/database'
import type { Project } from '@/domain/projects/project.types'
import type { CreateProjectInput, ProjectChanges } from '@/domain/projects/project.commands'

export const projectsApi = boardApi.injectEndpoints({
  endpoints: (build) => ({
    unassignTasksFromProject: build.mutation<ProjectTaskAssignmentResult, UnassignTasksFromProjectInput>({
      queryFn: boardMutation(projectTaskService.unassignTasksFromProject, 'Could not move tasks between projects.'),
    }),
    assignTasksToProject: build.mutation<ProjectTaskAssignmentResult, AssignTasksToProjectInput>({
      queryFn: boardMutation(projectTaskService.assignTasksToProject, 'Could not move tasks between projects.'),
    }),
    unassignTeamsFromProject: build.mutation<ProjectTeamAssignmentResult, AssignTeamsToProjectInput>({
      queryFn: boardMutation(projectTeamService.unassignTeamsFromProject, 'Could not unassign teams and projects.'),
    }),
    unassignUsersFromProject: build.mutation<UserProjectAssignmentResult, AssignUsersToProjectInput>({
      queryFn: boardMutation(userProjectService.unassignUsersFromProject, 'Could not change user membership.'),
    }),
    assignUsersToProject: build.mutation<UserProjectAssignmentResult, AssignUsersToProjectInput>({
      queryFn: boardMutation(userProjectService.assignUsersToProject, 'Could not assign users to projects.'),
    }),
    assignTeamsToProject: build.mutation<ProjectTeamAssignmentResult, AssignTeamsToProjectInput>({
      queryFn: boardMutation(projectTeamService.assignTeamsToProject, 'Could not assign teams and projects.'),
    }),
    fetchAllProjects: build.query<true, void>({
      queryFn: boardQuery(projectsTable, boardEntitiesLoaded.projects, 'Could not load projects.'),
      providesTags: ['ProjectsList'],
    }),
    createProject: build.mutation<Project, CreateProjectInput>({
      queryFn: boardMutation(projectsService.createProject, 'Could not create project.'),
    }),
    updateProject: build.mutation<Project, { id: string; changes: ProjectChanges }>({
      queryFn: boardMutation(({ id, changes }) => projectsService.updateProject(id, changes), 'Could not update project.'),
    }),
    deleteProject: build.mutation<string, string>({
      queryFn: boardMutation(projectsService.deleteProject, 'Could not delete project.'),
    }),
  }),
})

export const {
  useUnassignTasksFromProjectMutation,
  useAssignTasksToProjectMutation,
  useUnassignTeamsFromProjectMutation,
  useUnassignUsersFromProjectMutation,
  useAssignUsersToProjectMutation,
  useAssignTeamsToProjectMutation,
  useFetchAllProjectsQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
} = projectsApi
