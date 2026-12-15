import { describe, expect, it } from 'vitest'
import { countedFromCounters, countedGuests, countsKids, DEFAULT_KIDS_RULE as rule, guestCountSummary, kidsRuleText, maxKidsFor, maxPeopleFor } from './guestCount'

describe('guest count (kids under 5: every full 5 count as one guest, fewer are free)', () => {
  it('counts guests', () => {
    expect(countedGuests(4, 0, rule)).toBe(4)
    expect(countedGuests(7, 3, rule)).toBe(4) // 4 people + 3 kids
    expect(countedGuests(8, 5, rule)).toBe(4) // 3 people + 5 kids
    expect(countedFromCounters(9, 4, rule)).toBe(9) // the screenshot: 9 people + 4 kids = 9 of 10
    expect(countedFromCounters(2, 6, rule)).toBe(3) // 6 kids = 1 guest + 1 free kid
    expect(countedFromCounters(3, 10, rule)).toBe(5)
  })
  it('the most kids and people that fit', () => {
    expect(maxKidsFor(10, 10, rule)).toBe(4) // full: up to 4 kids are still free
    expect(maxKidsFor(9, 10, rule)).toBe(9) // one place: 5-9 kids = 1 guest
    expect(maxPeopleFor(4, 10, rule)).toBe(10)
    expect(maxPeopleFor(6, 4, rule)).toBe(3)
  })
  it('follows the settings', () => {
    const three = { underAge: 6, perGuest: 3 }
    expect(countedFromCounters(1, 4, three)).toBe(2)
    expect(kidsRuleText(three)).toBe('Every 3 kids under 6 count as 1 guest (fewer are free)')
    expect(kidsRuleText({ underAge: 5, perGuest: 1 }, 'person')).toBe('Each kid under 5 counts as 1 person')
  })
  it('the live line under the counters', () => {
    expect(guestCountSummary(9, 0, 10, rule)).toMatchObject({ title: 'Counts as 9 of 10 guests', detail: '9 people', fullNote: null })
    expect(guestCountSummary(9, 4, 10, rule).detail).toBe('9 people + 4 kids under 5 (free)')
    expect(guestCountSummary(9, 5, 10, rule)).toMatchObject({ counted: 10, title: 'Counts as 10 of 10 guests', detail: '9 people + 5 kids under 5 (= 1 guest)', fullNote: null })
    expect(guestCountSummary(9, 9, 10, rule).fullNote).toMatch(/^Full: one more kid/)
    expect(guestCountSummary(2, 5, 2, rule, 'person')).toMatchObject({ title: 'Counts as 3 of 2 people', detail: '2 people + 5 kids under 5 (= 1 person)' })
  })
  it('older bookings keep their kids as full guests', () => {
    expect(countsKids({ kidsUnder5: true })).toBe(true)
    expect(countsKids({ package: { name: 'Silver' } })).toBe(true)
    expect(countsKids({})).toBe(false)
  })
})
