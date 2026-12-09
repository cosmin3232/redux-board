import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '@/app/store'
import { selectAllTasks } from '@/features/tasks/state/tasks.selectors'
import { usersAdapter } from './users.adapter'

export const {
  selectAll: selectAllUsers,
  selectById: selectUserById,
  selectIds: selectUserIds,
  selectTotal: selectUserCount,
} = usersAdapter.getSelectors<RootState>((state) => state.users)

export const selectUsersByTeam = createSelector(
  [selectAllUsers, (_state: RootState, teamId: string) => teamId],
  (users, teamId) => users.filter((user) => user.assignedTeams.includes(teamId)),
)

export const selectUsersByProject = createSelector(
  [selectAllUsers, (_state: RootState, projectId: string) => projectId],
  (users, projectId) => users.filter((user) => user.assignedProjects.includes(projectId)),
)

export const selectUsersById = createSelector(
  [selectAllUsers, (_state: RootState, userIds: string[]) => userIds],
  (users, userIds) => {
    const ids = new Set(userIds)
    return users.filter((user) => ids.has(user.id))
  },
)

export const selectTasksAssignedToUser = createSelector(
  [selectAllTasks, (_state: RootState, userId: string) => userId],
  (tasks, userId) => tasks.filter((task) => task.taskOwner === userId),
)
