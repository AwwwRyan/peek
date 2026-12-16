import { describe, expect, it } from 'vitest'
import { dayIn, nextStreak } from '../functions/src/streak'

describe('streaks (India time)', () => {
  it('first Peek ever starts at 1', () => expect(nextStreak(null, 0, '2026-12-16')).toBe(1))
  it('the next day adds one', () => expect(nextStreak('2026-12-15', 4, '2026-12-16')).toBe(5))
  it('a second Peek the same day changes nothing', () => expect(nextStreak('2026-12-16', 5, '2026-12-16')).toBe(5))
  it('a missed day restarts at 1', () => expect(nextStreak('2026-12-14', 9, '2026-12-16')).toBe(1))
  it('works across month and year ends', () => {
    expect(nextStreak('2026-11-30', 2, '2026-12-01')).toBe(3)
    expect(nextStreak('2026-12-31', 2, '2027-01-01')).toBe(3)
  })
  it('the day changes at midnight in India, not UTC', () => {
    expect(dayIn(new Date('2026-12-16T18:29:00Z'))).toBe('2026-12-16') // 23:59 IST
    expect(dayIn(new Date('2026-12-16T18:31:00Z'))).toBe('2026-12-17') // 00:01 IST
  })
})
