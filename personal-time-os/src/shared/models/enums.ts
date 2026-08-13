/**
 * Status/value enums as union types (spec doc `03`).
 * Union types instead of TS `enum` — keeps output erasable.
 */

export type SessionStatus = 'active' | 'completed' | 'cancelled'

export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed'

export type TaskSource = 'local' | 'microsoft_todo'

/** Operations the sync queue can carry (Phase 5 consumes these). */
export type SyncOperation = 'create' | 'update' | 'delete' | 'markComplete'

export type SyncEntityType = 'commitment' | 'task' | 'work_session' | 'microsoft_task'