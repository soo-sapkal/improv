import type { AppDb } from '../db'
import type { WorkSession, StartSessionInput } from '../../../shared/models/workSession'
import { AppError, ErrorCodes } from '../../../core/errors/appError'
import { newUuid } from '../../../core/utils/uuid'
import { endOfDay, dateOnly } from '../../../core/utils/dateTimeUtils'
import { enqueueSyncOp } from './syncEnqueue'

/**
 * Work session repository — the timer's only data access point
 * (spec §67). Enforces the single-active-session invariant by
 * throwing when a second session is started.
 */
export class WorkSessionRepository {
  private readonly db: AppDb

  constructor(db: AppDb) {
    this.db = db
  }

  /** Recover the active session on app boot (spec §17). */
  async getActiveSession(): Promise<WorkSession | undefined> {
    const active = await this.db.workSessions
      .where('status')
      .equals('active')
      .toArray()
    // Invariant guarantees at most one; sort defensively and take earliest.
    active.sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime())
    return active[0]
  }

  async getById(id: string): Promise<WorkSession | undefined> {
    return this.db.workSessions.get(id)
  }

  /**
   * Sessions that start within the range OR end within the range —
   * catches midnight-crossing sessions (spec §22). Placement uses
   * startedAt; splitting happens in the analytics service.
   */
  async getSessionsInRange(from: Date, to: Date): Promise<WorkSession[]> {
    const rangeEnd = endOfDay(to)
    const sessions = await this.db.workSessions
      .where('endedAt')
      .between(from, rangeEnd, true, true)
      .toArray()
    const startedInRange = await this.db.workSessions
      .where('startedAt')
      .between(from, rangeEnd, true, true)
      .toArray()
    const byId = new Map<string, WorkSession>()
    for (const s of [...sessions, ...startedInRange]) byId.set(s.id, s)
    return [...byId.values()]
      .filter((s) => s.status === 'completed')
      .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime())
  }

  async getSessionsForDay(day: Date): Promise<WorkSession[]> {
    const start = dateOnly(day)
    return this.getSessionsInRange(start, start)
  }

  /** Sessions still waiting to be pushed to the cloud (Phase 5 drains). */
  async getPendingSyncSessions(): Promise<WorkSession[]> {
    return this.db.workSessions
      .where('syncStatus')
      .equals('pending')
      .toArray()
  }

  /**
   * Start a new session. THROWS AppError('single_active_session') if a
   * session is already active — the invariant is enforced here, at the
   * data layer, so every call path is safe (spec §17, §94).
   */
  async startSession(input: StartSessionInput): Promise<WorkSession> {
    const existing = await this.getActiveSession()
    if (existing !== undefined) {
      throw new AppError(
        `Cannot start a new session while session ${existing.id} is active. Stop the current session first.`,
        ErrorCodes.singleActiveSession,
      )
    }

    const now = new Date()
    const session: WorkSession = {
      id: newUuid(),
      userId: input.userId,
      commitmentId: input.commitmentId,
      taskId: input.taskId,
      startedAt: now,
      endedAt: undefined,
      status: 'active',
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    }
    await this.db.workSessions.add(session)
    await enqueueSyncOp(this.db, {
      entityType: 'work_session',
      entityId: session.id,
      operation: 'create',
      payload: JSON.stringify(session),
    })
    return session
  }

  /** Complete the session: sets endedAt + status, duration is derived. */
  async stopSession(sessionId: string): Promise<WorkSession> {
    const existing = await this.getById(sessionId)
    if (!existing) throw new AppError('Session not found', ErrorCodes.database)

    const now = new Date()
    const updated: WorkSession = {
      ...existing,
      endedAt: now,
      status: 'completed',
      syncStatus: 'pending',
      updatedAt: now,
    }
    await this.db.workSessions.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'work_session',
      entityId: sessionId,
      operation: 'update',
      payload: JSON.stringify(updated),
    })
    return updated
  }

  /**
   * Discard the session. Soft-cancel — the row is kept for audit
   * (spec §21), excluded from analytics.
   */
  async cancelSession(sessionId: string): Promise<void> {
    const existing = await this.getById(sessionId)
    if (!existing) return

    const now = new Date()
    const updated: WorkSession = {
      ...existing,
      endedAt: now,
      status: 'cancelled',
      syncStatus: 'pending',
      updatedAt: now,
    }
    await this.db.workSessions.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'work_session',
      entityId: sessionId,
      operation: 'update',
      payload: JSON.stringify(updated),
    })
  }
}