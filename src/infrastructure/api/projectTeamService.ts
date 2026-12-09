import { changeIds, requireRecord, writeBoard } from '@/infrastructure/persistence/writeBoard'
import type {
  AssignTeamsToProjectInput, AssignProjectsToTeamInput, ProjectTeamAssignmentResult,
} from '@/domain/projects/project-team.commands'

function changeAssignments(projectIds: string[], teamIds: string[], remove = false) {
  return writeBoard<ProjectTeamAssignmentResult>(remove ? 'project.unassign-team' : 'project.assign-team', ({ projects, teams, users }) => {
    const affectedProjects = [...new Set(projectIds)].map((id) => requireRecord(projects, id, 'Project not found.'))
    const affectedTeams = [...new Set(teamIds)].map((id) => requireRecord(teams, id, 'Team not found.'))
    const now = Date.now()
    for (const project of affectedProjects) {
      const assignedTeams = changeIds(project.assignedTeams, teamIds, remove)
      if (assignedTeams.length !== project.assignedTeams.length) {
        project.assignedTeams = assignedTeams
        project.updatedAt = now
      }
    }
    // Clear both sides before reconciliation, which also reads legacy reverse links.
    for (const team of affectedTeams) {
      team.assignedProjects = changeIds(team.assignedProjects, projectIds, remove)
    }
    return { projects: [...projects.values()], teams: [...teams.values()], users: [...users.values()] }
  })
}

export const projectTeamService = {
  assignTeamsToProject({ projectId, teamIds }: AssignTeamsToProjectInput) {
    return changeAssignments([projectId], teamIds)
  },
  assignProjectsToTeam({ teamId, projectIds }: AssignProjectsToTeamInput) {
    return changeAssignments(projectIds, [teamId])
  },
  unassignTeamsFromProject({ projectId, teamIds }: AssignTeamsToProjectInput) {
    return changeAssignments([projectId], teamIds, true)
  },
  unassignProjectsFromTeam({ teamId, projectIds }: AssignProjectsToTeamInput) {
    return changeAssignments(projectIds, [teamId], true)
  },
}
