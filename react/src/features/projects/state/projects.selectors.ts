import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '@/app/store'
import { projectsAdapter } from './projects.adapter'

export const {
  selectAll: selectAllProjects,
  selectById: selectProjectById,
  selectIds: selectProjectIds,
  selectTotal: selectProjectCount,
} = projectsAdapter.getSelectors<RootState>((state) => state.projects)

export const selectProjectsByUser = createSelector(
  [selectAllProjects, (_state: RootState, userId: string) => userId],
  (records, userId) => records.filter((record) => record.assignedUsers.includes(userId)),
)

export const selectProjectsByTeam = createSelector(
  [selectAllProjects, (_state: RootState, id: string) => id],
  (records, id) => records.filter((record) => record.assignedTeams.includes(id)),
)
