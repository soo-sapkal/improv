import type { WorkSession } from '../../../shared/models/workSession'
import type { Commitment } from '../../../shared/models/commitment'
import type { CommitmentSummary, RangeSummary } from '../../../shared/models/analytics'
import type { DailySessionSlice } from '../../../shared/models/dailySessionSlice'
import { dateOnly, endOfDay } from '../../../core/utils/dateTimeUtils'

/**
 * Analytics service (spec §70). Pure logic, no UI, no storage access —
 * fully testable. Handles midnight splitting (§22) and weekly target
 * comparison (§25).
 */
export class AnalyticsService {
  /**
   * Split a session across day boundaries. A 23:30→01:30 session yields
   * slice 1 (30 min, day 1) + slice 2 (90 min, day 2).
   */
  splitSessionAcrossDays(session: WorkSession): DailySessionSlice[] {
    if (session.endedAt === undefined) {
      throw new Error('Cannot split an active session')
    }

    const slices: DailySessionSlice[] = []
    let cursor = session.startedAt
    const end = session.endedAt

    while (cursor.getTime() < end.getTime()) {
      // Boundary is the next midnight (00:00:00.000), NOT 23:59:59.999 —
      // so a 23:00→01:00 session contributes exactly 1h to each day.
      const dayEnd = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + 1,
      )
      const sliceEnd = dayEnd.getTime() < end.getTime() ? dayEnd : end

      slices.push({
        sessionId: session.id,
        commitmentId: session.commitmentId,
        taskId: session.taskId,
        day: dateOnly(cursor),
        sliceStart: cursor,
        sliceEnd,
        duration: sliceEnd.getTime() - cursor.getTime(),
      })

      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)
    }

    return slices
  }

  /** All day-slices for sessions within a date range. */
  getSlicesForRange(
    sessions: WorkSession[],
    from: Date,
    to: Date,
  ): DailySessionSlice[] {
    const rangeStart = dateOnly(from).getTime()
    const rangeEnd = endOfDay(to).getTime()

    return sessions
      .flatMap((s) => this.splitSessionAcrossDays(s))
      .filter((slice) => {
        const day = dateOnly(slice.day).getTime()
        return day >= rangeStart && day <= rangeEnd
      })
  }

  /**
   * Build a RangeSummary from sessions + commitments.
   * - Weekly target is applied ONLY when the range is exactly one
   *   Monday→Sunday week (inDays === 6) — locked decision; partial
   *   weeks compare actual time only.
   * - sessionCount counts DISTINCT session ids per commitment (a
   *   midnight-crossing session is one session, not two).
   * - Commitments with zero time in range are omitted.
   */
  buildSummary(input: {
    sessions: WorkSession[]
    commitments: Commitment[]
    from: Date
    to: Date
  }): RangeSummary {
    const { commitments, from, to } = input
    const completed = input.sessions.filter((s) => s.status === 'completed')
    const slices = this.getSlicesForRange(completed, from, to)

    const timeByCommitment = new Map<string, number>()
    const countByCommitment = new Map<string, number>()
    const sessionsSeen = new Set<string>()

    for (const slice of slices) {
      timeByCommitment.set(
        slice.commitmentId,
        (timeByCommitment.get(slice.commitmentId) ?? 0) + slice.duration,
      )
      if (!sessionsSeen.has(slice.sessionId)) {
        sessionsSeen.add(slice.sessionId)
        countByCommitment.set(
          slice.commitmentId,
          (countByCommitment.get(slice.commitmentId) ?? 0) + 1,
        )
      }
    }

    const isOneWeek = to.getTime() - from.getTime() === 6 * 86_400_000

    const byCommitment: CommitmentSummary[] = commitments
      .map((c) => {
        const totalTime = timeByCommitment.get(c.id)
        if (totalTime === undefined) return undefined
        return {
          commitmentId: c.id,
          commitmentName: c.name,
          commitmentEmoji: c.emoji,
          colorIndex: c.colorIndex,
          totalTime,
          weeklyTarget: isOneWeek ? c.weeklyTargetMinutes * 60_000 : 0,
          sessionCount: countByCommitment.get(c.id) ?? 0,
        }
      })
      .filter((c): c is CommitmentSummary => c !== undefined)
      .sort((a, b) => b.totalTime - a.totalTime)

    const totalTracked = byCommitment.reduce(
      (sum, c) => sum + c.totalTime,
      0,
    )

    return { from, to, totalTracked, byCommitment }
  }
}