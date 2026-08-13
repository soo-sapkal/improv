import { format } from 'date-fns'
import { isSameDay } from './dateTimeUtils'

/**
 * Human date/time labels (spec doc `03`, TimeFormatter).
 * Intentionally thin over date-fns so UI code stays declarative.
 */
export const TimeFormatter = {
  /** "Wed, 14 Aug" */
  formatDay(d: Date): string {
    return format(d, 'EEE, d MMM')
  },

  /** "9:24 PM" */
  formatTime(d: Date): string {
    return format(d, 'h:mm a')
  },

  /** "14 Aug" */
  formatShort(d: Date): string {
    return format(d, 'd MMM')
  },

  formatDateRange(from: Date, to: Date): string {
    if (isSameDay(from, to)) return TimeFormatter.formatDay(from)
    return `${TimeFormatter.formatShort(from)} – ${TimeFormatter.formatShort(to)}`
  },
}