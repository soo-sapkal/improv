/**
 * A session's contribution to a single calendar day.
 * A session crossing midnight produces two slices — one per day (spec §22).
 */
export interface DailySessionSlice {
  sessionId: string
  commitmentId: string
  taskId?: string
  /** Calendar day (date only, time zeroed). */
  day: Date
  /** Actual start within this day. */
  sliceStart: Date
  /** Actual end within this day. */
  sliceEnd: Date
  /** Milliseconds contributed to this day. */
  duration: number
}