import Dexie from 'dexie'
import { openDatabase, type AppDb } from '../../services/local_db/db'

/**
 * Fresh isolated IndexedDB database for a test (spec §17.2).
 * Each call returns a NEW AppDb over a unique DB name, so tests never
 * share state. Callers must `close()` in teardown.
 */
export function openTestDb(): AppDb {
  const name = `test-${crypto.randomUUID()}`
  return openDatabase(name)
}

/** Delete a test database and its backing IndexedDB entirely. */
export async function deleteTestDb(db: AppDb): Promise<void> {
  const name = db.name
  db.close()
  await Dexie.delete(name)
}