export interface HistoryEntry {
  id: string
  userId: string
  action: string
  timestamp: number
}

export type CreateHistoryEntry = Pick<HistoryEntry, 'userId' | 'action'>
