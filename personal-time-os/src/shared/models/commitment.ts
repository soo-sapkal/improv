/**
 * A commitment — a major area of responsibility (spec §13).
 */
export interface Commitment {
  /** Client-generated UUID — stable across sync (spec invariant #7). */
  id: string
  userId: string
  name: string
  description?: string
  /** e.g. "🚀" */
  emoji: string
  /** Index into COMMITMENT_COLORS (app constants). */
  colorIndex: number
  weeklyTargetMinutes: number
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export type CommitmentInput = {
  name: string
  description?: string
  emoji: string
  colorIndex: number
  weeklyTargetMinutes: number
}