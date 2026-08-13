import type { AppDb } from '../db'
import type { SyncEntityType, SyncOperation } from '../../../shared/models/enums'
import type { SyncQueueItem } from '../../../shared/models/syncQueueItem'
import { newUuid } from '../../../core/utils/uuid'

export type EnqueueInput = {
  entityType: SyncEntityType
  entityId: string
  operation: SyncOperation
  /** Full row JSON — the queue payload is authoritative for push. */
  payload: string
}

/**
 * Append an operation to the sync queue (spec §40). Writes always go
 * local-first; the SyncManager (Phase 5) drains the queue to Supabase.
 */
export async function enqueueSyncOp(
  db: AppDb,
  input: EnqueueInput,
): Promise<SyncQueueItem> {
  const item: SyncQueueItem = {
    id: newUuid(),
    entityType: input.entityType,
    entityId: input.entityId,
    operation: input.operation,
    payload: input.payload,
    createdAt: new Date(),
    retryCount: 0,
    status: 'pending',
  }
  await db.syncQueue.add(item)
  return item
}