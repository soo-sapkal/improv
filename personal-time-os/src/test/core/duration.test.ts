import { describe, expect, it } from 'vitest'
import { formatHoursMinutes, formatTimer } from '../../core/utils/duration'

describe('formatHoursMinutes', () => {
  it('zero duration', () => {
    expect(formatHoursMinutes(0)).toBe('0m')
  })

  it('minutes only', () => {
    expect(formatHoursMinutes(45 * 60 * 1000)).toBe('45m')
  })

  it('hours only', () => {
    expect(formatHoursMinutes(3 * 60 * 60 * 1000)).toBe('3h')
  })

  it('hours and minutes', () => {
    expect(formatHoursMinutes((2 * 60 + 41) * 60 * 1000)).toBe('2h 41m')
  })
})

describe('formatTimer', () => {
  it('zero duration shows 00:00:00', () => {
    expect(formatTimer(0)).toBe('00:00:00')
  })

  it('formats correctly with padding', () => {
    expect(formatTimer((1 * 3600 + 5 * 60 + 3) * 1000)).toBe('01:05:03')
  })

  it('hours greater than 9 are not padded beyond 2 digits', () => {
    expect(formatTimer(12 * 60 * 60 * 1000)).toBe('12:00:00')
  })
})