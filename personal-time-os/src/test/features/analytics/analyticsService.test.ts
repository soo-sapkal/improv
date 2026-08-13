import { describe, expect, it } from 'vitest'
import { AnalyticsService } from '../../../features/analytics/data/analyticsService'
import type { Commitment } from '../../../shared/models/commitment'
import type { WorkSession } from '../../../shared/models/workSession'

const service = new AnalyticsService()

function makeCommitment(
  id: string,
  weeklyTargetMinutes = 0,
): Commitment {
  return {
    id,
    userId: 'u1',
    name: `Test ${id}`,
    emoji: '📌',
    colorIndex: 0,
    weeklyTargetMinutes,
    active: true,
    createdAt: new Date(2024, 0, 1),
    updatedAt: new Date(2024, 0, 1),
  }
}

function makeSession(
  commitmentId: string,
  start: Date,
  end: Date,
): WorkSession {
  return {
    id: `session-${start.getTime()}`,
    userId: 'u1',
    commitmentId,
    startedAt: start,
    endedAt: end,
    status: 'completed',
    syncStatus: 'synced',
    createdAt: start,
    updatedAt: end,
  }
}

describe('AnalyticsService.buildSummary', () => {
  it('empty sessions returns zero totals', () => {
    const summary = service.buildSummary({
      sessions: [],
      commitments: [makeCommitment('c1')],
      from: new Date(2024, 5, 17),
      to: new Date(2024, 5, 23),
    })
    expect(summary.totalTracked).toBe(0)
    expect(summary.byCommitment).toHaveLength(0)
  })

  it('single session totals correctly', () => {
    const session = makeSession(
      'c1',
      new Date(2024, 5, 17, 9, 0),
      new Date(2024, 5, 17, 11, 30),
    )
    const summary = service.buildSummary({
      sessions: [session],
      commitments: [makeCommitment('c1')],
      from: new Date(2024, 5, 17),
      to: new Date(2024, 5, 23),
    })

    expect(summary.totalTracked).toBe(2.5 * 60 * 60 * 1000)
    expect(summary.byCommitment).toHaveLength(1)
    expect(summary.byCommitment[0]?.totalTime).toBe(2.5 * 60 * 60 * 1000)
  })

  it('midnight-crossing session is split correctly', () => {
    // Session starts at 23:00 on 17 June and ends at 01:00 on 18 June
    const session = makeSession(
      'c1',
      new Date(2024, 5, 17, 23, 0),
      new Date(2024, 5, 18, 1, 0),
    )

    const summaryDay1 = service.buildSummary({
      sessions: [session],
      commitments: [makeCommitment('c1')],
      from: new Date(2024, 5, 17),
      to: new Date(2024, 5, 17),
    })

    const summaryDay2 = service.buildSummary({
      sessions: [session],
      commitments: [makeCommitment('c1')],
      from: new Date(2024, 5, 18),
      to: new Date(2024, 5, 18),
    })

    // Day 1 gets 1 hour (23:00 → midnight)
    expect(summaryDay1.totalTracked).toBeCloseTo(60 * 60 * 1000, 3)
    // Day 2 gets 1 hour (midnight → 01:00)
    expect(summaryDay2.totalTracked).toBeCloseTo(60 * 60 * 1000, 3)
  })

  it('sessions from multiple commitments are grouped separately', () => {
    const sessions = [
      makeSession('c1', new Date(2024, 5, 17, 9, 0), new Date(2024, 5, 17, 11, 0)),
      makeSession('c2', new Date(2024, 5, 17, 13, 0), new Date(2024, 5, 17, 14, 30)),
    ]

    const summary = service.buildSummary({
      sessions,
      commitments: [makeCommitment('c1'), makeCommitment('c2')],
      from: new Date(2024, 5, 17),
      to: new Date(2024, 5, 23),
    })

    expect(summary.byCommitment).toHaveLength(2)
    expect(summary.totalTracked).toBe(3.5 * 60 * 60 * 1000)
  })

  it('cancelled sessions are excluded from totals', () => {
    const cancelled: WorkSession = {
      id: 'cancelled-1',
      userId: 'u1',
      commitmentId: 'c1',
      startedAt: new Date(2024, 5, 17, 9, 0),
      endedAt: new Date(2024, 5, 17, 10, 0),
      status: 'cancelled',
      syncStatus: 'synced',
      createdAt: new Date(2024, 5, 17),
      updatedAt: new Date(2024, 5, 17),
    }

    const summary = service.buildSummary({
      sessions: [cancelled],
      commitments: [makeCommitment('c1')],
      from: new Date(2024, 5, 17),
      to: new Date(2024, 5, 17),
    })

    expect(summary.totalTracked).toBe(0)
  })

  it('weekly target appears only when range is exactly one week', () => {
    const session = makeSession(
      'c1',
      new Date(2024, 5, 17, 9, 0),
      new Date(2024, 5, 17, 15, 0), // 6 hours
    )
    const commitment = makeCommitment('c1', 600) // 10h target

    const summary = service.buildSummary({
      sessions: [session],
      commitments: [commitment],
      from: new Date(2024, 5, 17), // Monday
      to: new Date(2024, 5, 23), // Sunday — exactly 6 days difference
    })

    const entry = summary.byCommitment[0]
    expect(entry?.weeklyTarget).toBe(10 * 60 * 60 * 1000)
    expect(targetPct(entry)).toBeCloseTo(0.6, 2)
  })

  it('weekly target is omitted for a partial range', () => {
    const session = makeSession(
      'c1',
      new Date(2024, 5, 17, 9, 0),
      new Date(2024, 5, 17, 10, 0),
    )
    const commitment = makeCommitment('c1', 600)

    const summary = service.buildSummary({
      sessions: [session],
      commitments: [commitment],
      from: new Date(2024, 5, 17),
      to: new Date(2024, 5, 19), // 2 days — not a full week
    })

    expect(summary.byCommitment[0]?.weeklyTarget).toBe(0)
  })
})

function targetPct(
  entry: { totalTime: number; weeklyTarget: number } | undefined,
): number {
  if (entry === undefined || entry.weeklyTarget === 0) return 0
  return entry.totalTime / entry.weeklyTarget
}