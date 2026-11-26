import { describe, expect, it } from 'vitest'
import {
  dateKeyOf,
  fallbackSlots,
  groupByDay,
  monthRange,
  timeOf,
  todayInColombia,
} from '@/lib/booking-slots'

describe('booking slots (Colombia time)', () => {
  it('uses Colombia midnight for the month range', () => {
    expect(monthRange(2026, 11)).toEqual({
      from: '2026-12-01T05:00:00.000Z',
      to: '2027-01-01T05:00:00.000Z',
    })
  })

  it('formats day and time in Colombia, not in UTC', () => {
    // 02:00 UTC del 1-dic = 21:00 del 30-nov en Colombia.
    expect(dateKeyOf('2026-12-01T02:00:00.000Z')).toBe('2026-11-30')
    expect(timeOf('2026-11-30T14:00:00.000Z')).toBe('09:00')
    expect(todayInColombia(new Date('2026-12-01T02:00:00.000Z'))).toEqual({
      year: 2026,
      month: 10,
      day: 30,
    })
  })

  it('groups slots by Colombian day, sorted', () => {
    expect(
      groupByDay(['2026-11-30T16:00:00.000Z', '2026-11-30T14:00:00.000Z', '2026-12-01T14:00:00.000Z']),
    ).toEqual({
      '2026-11-30': ['2026-11-30T14:00:00.000Z', '2026-11-30T16:00:00.000Z'],
      '2026-12-01': ['2026-12-01T14:00:00.000Z'],
    })
  })

  it('fallback: weekdays from 09:00 to 16:00 with one hour notice', () => {
    // Viernes 27-nov-2026, 15:30 en Colombia: solo queda… nada ese día (16:00 < 1 h).
    const slots = fallbackSlots(2026, 10, new Date('2026-11-27T20:30:00.000Z'))
    expect(slots[0]).toBe('2026-11-30T14:00:00.000Z')
    expect(slots).toHaveLength(8) // solo el lunes 30
  })
})
