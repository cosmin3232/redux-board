import { createSlice } from '@reduxjs/toolkit'
import { boardEntitiesChanged, boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { tasksAdapter } from './tasks.adapter'

const tasksSlice = createSlice({
  name: 'tasks',
  initialState: tasksAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(boardEntitiesChanged, (state, { payload }) => {
        const { upserts, removedIds } = payload.tasks
        tasksAdapter.removeMany(state, removedIds)
        tasksAdapter.setMany(state, upserts)
      })
      .addCase(boardEntitiesLoaded.tasks, (state, { payload }) => {
        tasksAdapter.setAll(state, payload)
      })
  },
})

export default tasksSlice.reducer
