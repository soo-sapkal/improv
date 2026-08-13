import { WEEK_START_DAY } from '../constants/app_constants'

/**
 * Date helpers (spec doc `03`, DateTimeUtils extension).
 * All operate on local time — timezone is the device timezone at
 * query time (spec §23 decision).
 */

/** Strip time — returns midnight on that date. */
export function dateOnly(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/** Monday of the week containing `d` (spec §23: Monday = first day). */
export function startOfWeek(d: Date): Date {
  const daysFromMonday =
    (d.getDay() - WEEK_START_DAY + 7) % 7
  return dateOnly(new Date(d.getTime() - daysFromMonday * 86_400_000))
}

/** Sunday of the week containing `d`. */
export function endOfWeek(d: Date): Date {
  return dateOnly(
    new Date(startOfWeek(d).getTime() + 6 * 86_400_000),
  )
}

/** Inclusive end-of-day boundary used by range queries. */
export function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}