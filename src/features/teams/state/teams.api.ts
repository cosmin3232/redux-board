import { boardApi, boardMutation, boardQuery } from '@/infrastructure/api/boardApi'
import { projectTeamService } from '@/infrastructure/api/projectTeamService'
import type { AssignProjectsToTeamInput, ProjectTeamAssignmentResult } from '@/domain/projects/project-team.commands'
import { teamsService } from '@/infrastructure/api/teamsService'
import { boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { teamsTable } from '@/infrastructure/persistence/database'
import type { Team } from '@/domain/teams/team.types'
import type { CreateTeamInput, TeamChanges } from '@/domain/teams/team.commands'

export const teamsApi = boardApi.injectEndpoints({
  endpoints: (build) => ({
    unassignProjectsFromTeam: build.mutation<ProjectTeamAssignmentResult, AssignProjectsToTeamInput>({
      queryFn: boardMutation(projectTeamService.unassignProjectsFromTeam, 'Could not unassign teams and projects.'),
    }),
    assignProjectsToTeam: build.mutation<ProjectTeamAssignmentResult, AssignProjectsToTeamInput>({
      queryFn: boardMutation(projectTeamService.assignProjectsToTeam, 'Could not assign teams and projects.'),
    }),
    fetchAllTeams: build.query<true, void>({
      queryFn: boardQuery(teamsTable, boardEntitiesLoaded.teams, 'Could not load teams.'),
      providesTags: ['TeamsList'],
    }),
    createTeam: build.mutation<Team, CreateTeamInput>({
      queryFn: boardMutation(teamsService.createTeam, 'Could not create team.'),
    }),
    updateTeam: build.mutation<Team, { id: string; changes: TeamChanges }>({
      queryFn: boardMutation(({ id, changes }) => teamsService.updateTeam(id, changes), 'Could not update team.'),
    }),
    deleteTeam: build.mutation<string, string>({
      queryFn: boardMutation(teamsService.deleteTeam, 'Could not delete team.'),
    }),
  }),
})

export const {
  useUnassignProjectsFromTeamMutation,
  useAssignProjectsToTeamMutation,
  useFetchAllTeamsQuery,
  useCreateTeamMutation,
  useUpdateTeamMutation,
  useDeleteTeamMutation,
} = teamsApi
