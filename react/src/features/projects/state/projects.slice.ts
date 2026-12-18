import { createSlice } from '@reduxjs/toolkit'
import { boardEntitiesChanged, boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { projectsAdapter } from './projects.adapter'

const projectsSlice = createSlice({
  name: 'projects',
  initialState: projectsAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(boardEntitiesChanged, (state, { payload }) => {
        const { upserts, removedIds } = payload.projects
        projectsAdapter.removeMany(state, removedIds)
        projectsAdapter.setMany(state, upserts)
      })
      .addCase(boardEntitiesLoaded.projects, (state, { payload }) => {
        projectsAdapter.setAll(state, payload)
      })
  },
})

export default projectsSlice.reducer
