import { create } from 'zustand'
import type { AppDb } from '../../../services/local_db/db'
import type { Commitment } from '../../../shared/models/commitment'
import type { WorkSession } from '../../../shared/models/workSession'
import { WorkSessionRepository } from '../../../services/local_db/repositories/workSessionRepository'
import { AppError } from '../../../core/errors/appError'
import { postTabSyncMessage } from '../../../core/utils/tabSync'
import type { TabSyncMessage } from '../../../core/utils/tabSync'

/**
 * Timer state (spec doc `04`). Lives in a Zustand store; the DB is the
 * source of truth, the store is a read-through mirror. `elapsed`
 * is ALWAYS `clock - startedAt` (spec §16) — never a counter.
 */

export interface TimerState {
  /** DB row of the active session, or null when idle. */
  activeSession: WorkSession | null
  /** Commitment of the active session (cached for UI). */
  activeCommitment: Commitment | null
  /** True until initial recovery (DB read) completes. */
  isRestoring: boolean
  error: string | null

  init: () => Promise<void>
  start: (userId: string, commitment: Commitment) => Promise<void>
  stop: () => Promise<void>
  cancel: () => Promise<void>
  /** Reflect a session from another tab (spec §76). */
  syncFromTab: (message: TabSyncMessage) => Promise<void>
}

export const useTimerStore = create<TimerState>((set, get) => ({
  activeSession: null,
  activeCommitment: null,
  isRestoring: true,
  error: null,

  /** Read-through: load the active session from the DB (spec §17). */
  async init() {
    set({ isRestoring: true, error: null })
    const db = getActiveDb()
    try {
      const session = await new WorkSessionRepository(db).getActiveSession()
      set({
        activeSession: session ?? null,
        activeCommitment: await readCommitment(db, session),
        isRestoring: false,
      })
    } catch (e) {
      set({
        isRestoring: false,
        error: e instanceof Error ? e.message : 'Failed to restore session',
      })
    }
  },

  async start(userId, commitment) {
    const existing = get().activeSession
    if (existing !== null) {
      throw new AppError(
        `Cannot start a new session while session ${existing.id} is active. Stop the current session first.`,
        'single_active_session',
      )
    }
    const db = getActiveDb()
    const session = await new WorkSessionRepository(db).startSession({
      userId,
      commitmentId: commitment.id,
    })
    set({ activeSession: session, activeCommitment: commitment, error: null })
    postTabSyncMessage(undefined, {
      type: 'session_started',
      sessionId: session.id,
      startedAt: session.startedAt.toISOString(),
    })
  },

  async stop() {
    const session = get().activeSession
    if (session === null) return
    const db = getActiveDb()
    const updated = await new WorkSessionRepository(db).stopSession(session.id)
    set({ activeSession: null, activeCommitment: null })
    postTabSyncMessage(undefined, {
      type: 'session_stopped',
      sessionId: updated.id,
      endedAt: updated.endedAt!.toISOString(),
    })
  },

  async cancel() {
    const session = get().activeSession
    if (session === null) return
    const db = getActiveDb()
    await new WorkSessionRepository(db).cancelSession(session.id)
    set({ activeSession: null, activeCommitment: null })
    postTabSyncMessage(undefined, {
      type: 'session_cancelled',
      sessionId: session.id,
    })
  },

  /** Re-read the active session from the DB (spec §76, other tab changed it). */
  async syncFromTab(_message) {
    const db = getActiveDb()
    const session = await new WorkSessionRepository(db).getActiveSession()
    set({
      activeSession: session ?? null,
      activeCommitment: await readCommitment(db, session),
    })
  },
}))

let activeDb: AppDb | undefined

function getActiveDb(): AppDb {
  if (activeDb === undefined) {
    throw new AppError('Timer not initialized — call init(db) first', 'database')
  }
  return activeDb
}

async function readCommitment(
  db: AppDb,
  session: WorkSession | null | undefined,
): Promise<Commitment | null> {
  if (session === null || session === undefined) return null
  return (await db.commitments.get(session.commitmentId)) ?? null
}

/** Wire the store to a DB instance (called once in main.tsx). */
export function setActiveDb(db: AppDb): void {
  activeDb = db
}