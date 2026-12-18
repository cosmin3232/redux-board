import type { MembershipChanges } from '@/domain/membershipChanges'
import type { Table, Transaction } from 'dexie'
import { historyService } from '@/infrastructure/api/historyService'
import { boardWriteTables, db, historyTable } from './database'
import { hasBoardChanges, readBoard, persistBoard, type BoardChanges, type BoardRecords } from './boardRecords'
import { getLocalUserId } from './localUserId'
import { reconcileRelationships } from './relationships'

export interface BoardWriteResult<T> {
  data: T
  changes: BoardChanges
}

export function writeBoardTransaction<T>(
  tables: Table[], action: string, write: (tx: Transaction) => Promise<BoardWriteResult<T>>,
): Promise<BoardWriteResult<T>> {
  return db.transaction('rw', [...tables, historyTable], async (tx) => {
    const result = await write(tx)
    if (hasBoardChanges(result.changes)) {
      await historyService.post({ userId: getLocalUserId(), action })
    }
    return result
  })
}

export function writeBoard<T>(action: string, write: (board: BoardRecords) => T | Promise<T>): Promise<BoardWriteResult<T>> {
  return writeBoardTransaction(boardWriteTables, action, async (tx) => {
    const before = await readBoard(tx)
    const board = structuredClone(before)
    const data = await write(board)
    reconcileRelationships(board)
    const changes = await persistBoard(tx, before, board)
    return { data, changes }
  })
}

export function requireRecord<T>(records: Map<string, T>, id: string, message: string): T {
  const record = records.get(id)
  if (record === undefined) throw new Error(message)
  return record
}

export function changeIds(current: string[], ids: string[], remove: boolean) {
  const requested = new Set(ids)
  return remove ? current.filter((id) => !requested.has(id)) : [...new Set([...current, ...requested])]
}

export function applyMembershipChanges(current: string[], { addedIds, removedIds }: MembershipChanges) {
  return changeIds(changeIds(current, removedIds, true), addedIds, false)
}

export function membershipUpdates({ addedIds, removedIds }: MembershipChanges) {
  const updates = new Map<string, boolean>()
  for (const id of removedIds) updates.set(id, false)
  for (const id of addedIds) updates.set(id, true)
  return updates
}
