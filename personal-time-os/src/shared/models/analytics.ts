/**
 * Analytics result models (spec §25, §56). All durations in milliseconds.
 */

/** Summary for one commitment over a time range. */
export interface CommitmentSummary {
  commitmentId: string
  commitmentName: string
  commitmentEmoji: string
  colorIndex: number
  /** Milliseconds tracked in range. */
  totalTime: number
  /** Weekly target in ms — 0 unless the range is exactly one week. */
  weeklyTarget: number
  /** Number of distinct sessions in range (unique by sessionId). */
  sessionCount: number
}

/** 0–1 fraction of target reached (0 when no target). */
export function targetPercentage(s: CommitmentSummary): number {
  if (s.weeklyTarget === 0) return 0
  return s.totalTime / s.weeklyTarget
}

/** Signed ms difference: actual − target (negative = short). */
export function targetDifference(s: CommitmentSummary): number {
  return s.totalTime - s.weeklyTarget
}

/** Full summary for a date range. */
export interface RangeSummary {
  from: Date
  to: Date
  /** Total tracked ms across all commitments in range. */
  totalTracked: number
  /** Sorted by most time spent, descending. */
  byCommitment: CommitmentSummary[]
}