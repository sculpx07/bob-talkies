import { describe, expect, it } from 'vitest'
import { countedFromCounters, countedGuests, countsKids, maxKidsFor, maxPeopleFor } from './guestCount'

describe('guest count (kids under 5: every 5 count as one guest)', () => {
  it('counts guests', () => {
    expect(countedGuests(4, 0)).toBe(4)
    expect(countedGuests(7, 3)).toBe(4) // 4 people + 3 kids
    expect(countedGuests(8, 5)).toBe(4) // 3 people + 5 kids
    expect(countedFromCounters(3, 9)).toBe(4)
  })
  it('the most kids and people that fit (Delight: 4)', () => {
    expect(maxKidsFor(4, 4)).toBe(4) // full: up to 4 kids count as nobody
    expect(maxKidsFor(3, 4)).toBe(9)
    expect(maxPeopleFor(5, 4)).toBe(3)
    expect(maxPeopleFor(0, 4)).toBe(4)
  })
  it('older bookings keep their kids as full guests', () => {
    expect(countsKids({ kidsUnder5: true })).toBe(true)
    expect(countsKids({ package: { name: 'Silver' } })).toBe(true)
    expect(countsKids({})).toBe(false)
  })
})
