import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '@/app/store'
import { teamsAdapter } from './teams.adapter'

export const {
  selectAll: selectAllTeams,
  selectById: selectTeamById,
  selectIds: selectTeamIds,
  selectTotal: selectTeamCount,
} = teamsAdapter.getSelectors<RootState>((state) => state.teams)

export const selectTeamsByUser = createSelector(
  [selectAllTeams, (_state: RootState, userId: string) => userId],
  (records, userId) => records.filter((record) => record.assignedUsers.includes(userId)),
)

export const selectTeamsByProject = createSelector(
  [selectAllTeams, (_state: RootState, id: string) => id],
  (records, id) => records.filter((record) => record.assignedProjects.includes(id)),
)
