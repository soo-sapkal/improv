import { describe, expect, it } from 'vitest'
import {
  isSessionActive,
  sessionDuration,
  sessionElapsed,
  type WorkSession,
} from '../../shared/models/workSession'

const baseSession: WorkSession = {
  id: 'test-id',
  userId: 'user-1',
  commitmentId: 'commitment-1',
  startedAt: new Date(2024, 5, 1, 10, 0, 0),
  status: 'active',
  syncStatus: 'pending',
  createdAt: new Date(2024, 5, 1, 10, 0, 0),
  updatedAt: new Date(2024, 5, 1, 10, 0, 0),
}

describe('WorkSession', () => {
  it('duration is null while session is active', () => {
    expect(sessionDuration(baseSession)).toBeNull()
  })

  it('duration is computed from timestamps when ended', () => {
    const ended: WorkSession = {
      ...baseSession,
      endedAt: new Date(2024, 5, 1, 12, 30, 0),
      status: 'completed',
    }
    expect(sessionDuration(ended)).toBe(2.5 * 60 * 60 * 1000)
  })

  it('elapsed is always clock - startedAt for active session', () => {
    const now = new Date(2024, 5, 1, 11, 0, 0)
    expect(sessionElapsed(baseSession, now)).toBe(60 * 60 * 1000)
  })

  it('isActive returns true only for active status', () => {
    expect(isSessionActive(baseSession)).toBe(true)
    const completed: WorkSession = { ...baseSession, status: 'completed' }
    expect(isSessionActive(completed)).toBe(false)
  })
})