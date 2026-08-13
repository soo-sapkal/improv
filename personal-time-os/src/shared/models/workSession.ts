import type { SessionStatus, SyncStatus } from './enums'

/**
 * A work session — the fundamental time record (spec §15).
 *
 * INVARIANT (spec §16): duration is ALWAYS derived from timestamps,
 * never stored. `endedAt === null` while the session is active.
 */
export interface WorkSession {
  /** Client-generated UUID — stable across sync (spec §42). */
  id: string
  userId: string
  commitmentId: string
  /** Optional — a session may not be tied to a task. */
  taskId?: string
  startedAt: Date
  /** null while ACTIVE. */
  endedAt?: Date
  status: SessionStatus
  syncStatus: SyncStatus
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export type StartSessionInput = {
  userId: string
  commitmentId: string
  taskId?: string
}

/** Duration of a completed session, or null while active. */
export function sessionDuration(s: WorkSession): number | null {
  if (s.endedAt === undefined) return null
  return s.endedAt.getTime() - s.startedAt.getTime()
}

/**
 * Elapsed time for a (possibly active) session against the given clock.
 * `now` is injected for testability — the timer is always
 * `clock - startedAt`, never an incrementing counter (spec §16).
 */
export function sessionElapsed(s: WorkSession, now: Date): number {
  return now.getTime() - s.startedAt.getTime()
}

export function isSessionActive(s: WorkSession): boolean {
  return s.status === 'active'
}