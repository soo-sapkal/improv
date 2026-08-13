import type { SyncEntityType, SyncOperation, SyncStatus } from './enums'

/**
 * A sync queue item — the offline-first write buffer (spec §40).
 * The SyncManager (Phase 5) drains these to Supabase.
 */
export interface SyncQueueItem {
  /** Client-generated UUID. */
  id: string
  entityType: SyncEntityType
  entityId: string
  operation: SyncOperation
  /** Full row JSON — the queue payload is authoritative for push. */
  payload: string
  createdAt: Date
  retryCount: number
  status: SyncStatus
  lastError?: string
}