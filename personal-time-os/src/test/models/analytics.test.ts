import { describe, expect, it } from 'vitest'
import {
  targetDifference,
  targetPercentage,
  type CommitmentSummary,
} from '../../shared/models/analytics'

function makeSummary(
  totalTime: number,
  weeklyTarget: number,
  sessionCount: number,
): CommitmentSummary {
  return {
    commitmentId: 'c1',
    commitmentName: 'Test',
    commitmentEmoji: '📌',
    colorIndex: 0,
    totalTime,
    weeklyTarget,
    sessionCount,
  }
}

describe('CommitmentSummary', () => {
  it('targetPercentage returns 0 when weeklyTarget is zero', () => {
    const summary = makeSummary(5 * 60 * 60 * 1000, 0, 3)
    expect(targetPercentage(summary)).toBe(0)
  })

  it('targetPercentage is correct when target is set', () => {
    const summary = makeSummary(7.5 * 60 * 60 * 1000, 10 * 60 * 60 * 1000, 5)
    expect(targetPercentage(summary)).toBeCloseTo(0.75, 3)
  })

  it('targetDifference is negative when short of target', () => {
    const summary = makeSummary(4 * 60 * 60 * 1000, 10 * 60 * 60 * 1000, 2)
    expect(targetDifference(summary)).toBeLessThan(0)
    expect(targetDifference(summary)).toBe(-6 * 60 * 60 * 1000)
  })
})