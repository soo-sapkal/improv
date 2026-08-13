import Dexie, { type EntityTable } from 'dexie'
import type { Commitment } from '../../shared/models/commitment'
import type { Task } from '../../shared/models/task'
import type { WorkSession } from '../../shared/models/workSession'
import type { SyncQueueItem } from '../../shared/models/syncQueueItem'

/** app_metadata key/value row (spec §39). */
export interface AppMetadata {
  key: string
  value: string
}

/**
 * Local database — IndexedDB via Dexie (offline-first source of truth,
 * spec §10). Mirror of the Drift schema from doc `02`, camelCase.
 *
 * Migration rule: bump the version number and add a `.version(n).stores()`
 * chain entry for every schema change (Phase 6 adds external MS fields).
 */
export class AppDb extends Dexie {
  commitments!: EntityTable<Commitment, 'id'>
  tasks!: EntityTable<Task, 'id'>
  workSessions!: EntityTable<WorkSession, 'id'>
  syncQueue!: EntityTable<SyncQueueItem, 'id'>
  appMetadata!: EntityTable<AppMetadata, 'key'>

  constructor(name = 'personal-time-os') {
    super(name)
    this.version(1).stores({
      commitments: 'id, userId',
      tasks: 'id, userId, commitmentId',
      workSessions:
        'id, userId, status, startedAt, endedAt, [status+startedAt], [status+endedAt]',
      syncQueue: 'id, status, [status+createdAt]',
      appMetadata: 'key',
    })
  }
}

/** Open the app database (optionally with a custom name for tests). */
export function openDatabase(name = 'personal-time-os'): AppDb {
  return new AppDb(name)
}