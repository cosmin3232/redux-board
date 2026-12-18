import { v4 as uuid } from 'uuid'
import { requireAdmin } from '@/app/session/currentUser'
import type { CreateHistoryEntry, HistoryEntry } from '@/domain/history/history.types'
import { historyTable } from '@/infrastructure/persistence/database'

export const historyService = {
  async get() {
    requireAdmin()
    return historyTable.orderBy('timestamp').reverse().toArray()
  },

  async post({ userId, action }: CreateHistoryEntry) {
    const entry: HistoryEntry = { id: uuid(), userId, action, timestamp: Date.now() }
    await historyTable.add(entry)
    return entry
  },
}
