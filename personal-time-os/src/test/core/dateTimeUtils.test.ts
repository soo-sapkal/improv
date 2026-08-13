import { describe, expect, it } from 'vitest'
import {
  dateOnly,
  endOfDay,
  endOfWeek,
  isSameDay,
  startOfWeek,
} from '../../core/utils/dateTimeUtils'

describe('dateTimeUtils', () => {
  it('dateOnly strips time', () => {
    const dt = new Date(2024, 5, 15, 14, 30, 45)
    expect(dateOnly(dt)).toEqual(new Date(2024, 5, 15))
  })

  it('endOfDay returns inclusive end boundary', () => {
    const dt = new Date(2024, 5, 15)
    expect(endOfDay(dt)).toEqual(new Date(2024, 5, 15, 23, 59, 59, 999))
  })

  it('isSameDay returns true for same date', () => {
    const a = new Date(2024, 5, 15, 8, 0)
    const b = new Date(2024, 5, 15, 23, 59)
    expect(isSameDay(a, b)).toBe(true)
  })

  it('isSameDay returns false for different dates', () => {
    const a = new Date(2024, 5, 15)
    const b = new Date(2024, 5, 16)
    expect(isSameDay(a, b)).toBe(false)
  })

  it('startOfWeek returns Monday', () => {
    // Wednesday, 19 June 2024
    const wednesday = new Date(2024, 5, 19)
    const monday = new Date(2024, 5, 17)
    expect(startOfWeek(wednesday)).toEqual(monday)
  })

  it('startOfWeek when already Monday returns same day', () => {
    const monday = new Date(2024, 5, 17)
    expect(startOfWeek(monday)).toEqual(monday)
  })

  it('endOfWeek returns Sunday', () => {
    const monday = new Date(2024, 5, 17)
    const sunday = new Date(2024, 5, 23)
    expect(endOfWeek(monday)).toEqual(sunday)
  })
})