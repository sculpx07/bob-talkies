import { describe, expect, it } from 'vitest'
import { slotTiming, venueNow } from './date'

// 14 Dec 2026, 14:39 in India = 09:09 UTC
const at = (iso: string) => new Date(iso)
const AFTERNOON = at('2026-12-14T09:09:00Z')

describe('venue time', () => {
  it('is India time whatever the computer’s zone', () => {
    expect(venueNow(AFTERNOON)).toEqual({ date: '2026-12-14', minutes: 14 * 60 + 39 })
    // 23:30 UTC is already the next day in India
    expect(venueNow(at('2026-12-14T23:30:00Z')).date).toBe('2026-12-15')
  })
})

describe('slotTiming', () => {
  it('a slot later today is upcoming; one under way is started; one over is finished', () => {
    expect(slotTiming('2026-12-14', '16:00', '17:30', AFTERNOON)).toBe('upcoming')
    expect(slotTiming('2026-12-14', '12:30', '15:30', AFTERNOON)).toBe('started')
    expect(slotTiming('2026-12-14', '09:00', '12:00', AFTERNOON)).toBe('finished')
  })

  it('other days', () => {
    expect(slotTiming('2026-12-15', '09:00', '12:00', AFTERNOON)).toBe('upcoming')
    expect(slotTiming('2026-12-13', '18:00', '21:00', AFTERNOON)).toBe('finished')
  })

  it('an overnight slot (21:30 – 00:30) is under way after midnight, then over', () => {
    const justAfterMidnight = at('2026-12-14T18:45:00Z') // 00:15 on 15 Dec in India
    expect(slotTiming('2026-12-14', '21:30', '00:30', justAfterMidnight)).toBe('started')
    expect(slotTiming('2026-12-14', '21:30', '00:30', at('2026-12-14T19:30:00Z'))).toBe('finished') // 01:00
    expect(slotTiming('2026-12-14', '21:30', '00:30', AFTERNOON)).toBe('upcoming')
  })
})
