import { configureStore } from '@reduxjs/toolkit'
import { boardApi } from '@/infrastructure/api/boardApi'

import tasksReducer from '@/features/tasks/state/tasks.slice'
import projectsReducer from '@/features/projects/state/projects.slice'
import teamsReducer from '@/features/teams/state/teams.slice'
import usersReducer from '@/features/users/state/users.slice'

export function createAppStore() {
  return configureStore({
    reducer: {
      tasks: tasksReducer,
      projects: projectsReducer,
      teams: teamsReducer,
      users: usersReducer,
      [boardApi.reducerPath]: boardApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(boardApi.middleware),
  })
}

export const store = createAppStore()

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch



