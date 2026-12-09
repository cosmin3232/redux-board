import { createSlice } from '@reduxjs/toolkit'
import { boardEntitiesChanged, boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { usersAdapter } from './users.adapter'

const usersSlice = createSlice({
  name: 'users',
  initialState: usersAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(boardEntitiesChanged, (state, { payload }) => {
        const { upserts, removedIds } = payload.users
        usersAdapter.removeMany(state, removedIds)
        usersAdapter.setMany(state, upserts)
      })
      .addCase(boardEntitiesLoaded.users, (state, { payload }) => {
        usersAdapter.setAll(state, payload)
      })
  },
})

export default usersSlice.reducer


