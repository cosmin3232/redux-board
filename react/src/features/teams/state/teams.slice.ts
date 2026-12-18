import { createSlice } from '@reduxjs/toolkit'
import { boardEntitiesChanged, boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { teamsAdapter } from './teams.adapter'

const teamsSlice = createSlice({
  name: 'teams',
  initialState: teamsAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(boardEntitiesChanged, (state, { payload }) => {
        const { upserts, removedIds } = payload.teams
        teamsAdapter.removeMany(state, removedIds)
        teamsAdapter.setMany(state, upserts)
      })
      .addCase(boardEntitiesLoaded.teams, (state, { payload }) => {
        teamsAdapter.setAll(state, payload)
      })
  },
})

export default teamsSlice.reducer
