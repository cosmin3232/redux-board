import { createApi, type BaseQueryApi } from '@reduxjs/toolkit/query/react'
import { boardEntitiesChanged } from '@/app/store/boardEntitiesChanged'
import type { UnknownAction } from '@reduxjs/toolkit'
import type { Table } from 'dexie'
import { db } from '@/infrastructure/persistence/database'
import { hasBoardChanges, type BoardChanges } from '@/infrastructure/persistence/boardRecords'
import type { BoardWriteResult } from '@/infrastructure/persistence/writeBoard'
import { apiBaseQuery } from './apiClient'

const listTags = {
  tasks: 'TaskList',
  users: 'UsersList',
  projects: 'ProjectsList',
  teams: 'TeamsList',
} as const satisfies Record<keyof BoardChanges, string>

export const boardApi = createApi({
  reducerPath: 'boardApi',
  baseQuery: apiBaseQuery,
  tagTypes: Object.values(listTags),
  refetchOnFocus: true,
  keepUnusedDataFor: 0,
  endpoints: () => ({}),
})

export function boardQuery<T>(
  table: Table<T, string>, loaded: (records: T[]) => UnknownAction, fallback: string,
) {
  return async (_input: void, { dispatch, signal }: BaseQueryApi) => {
    try {
      await db.transaction('r', table, async () => {
        const records = await table.toArray()
        // Publish this snapshot before another write to the table can commit.
        if (!signal.aborted) dispatch(loaded(records))
      })
      return { data: true as const }
    } catch {
      return { error: fallback }
    }
  }
}

export function boardMutation<Input, Output>(
  write: (input: Input) => Promise<BoardWriteResult<Output>>, fallback: string,
) {
  return async (input: Input, { dispatch }: BaseQueryApi) => {
    try {
      const { data, changes } = await write(input)
      if (hasBoardChanges(changes)) {
        dispatch(boardEntitiesChanged(changes))
      }
      return { data }
    } catch (error) {
      return { error: error instanceof Error ? error.message : fallback }
    }
  }
}

