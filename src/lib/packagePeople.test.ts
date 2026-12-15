import { describe, expect, it } from 'vitest'
import { packageExtraPeople, packageLimits, packagePeopleText } from './packagePeople'
import { countedGuests as packagePeople, maxKidsFor as maxPackageKids } from './guestCount'

const silver = packageLimits({ includedGuests: 2 })
const silverPlus = packageLimits({ includedGuests: 2, overflow: { enabled: true, maxGuests: 4, perGuestPaise: 30000 } })

describe('package people (kids under 5: every 5 count as one)', () => {
  it('counts people', () => {
    expect(packagePeople(6, 4)).toBe(2) // 2 people + 4 kids
    expect(packagePeople(6, 5)).toBe(2) // 1 person + 5 kids
    expect(packagePeople(12, 10)).toBe(4) // 2 people + 10 kids
    expect(packagePeople(3, 0)).toBe(3)
  })
  it('the limits: included, most, extra price', () => {
    expect(silver).toEqual({ included: 2, max: 2, perExtraPaise: 0 })
    expect(silverPlus).toEqual({ included: 2, max: 4, perExtraPaise: 30000 })
    expect(packageLimits({ includedGuests: 2, overflow: { enabled: false, maxGuests: 4, perGuestPaise: 30000 } })).toEqual(silver)
    expect(packageLimits({ includedGuests: 2, overflow: { enabled: true, maxGuests: 2, perGuestPaise: 30000 } })).toEqual(silver)
  })
  it('the most kids that still fit', () => {
    expect(maxPackageKids(2, 2)).toBe(4) // full: kids up to 4 count as nobody
    expect(maxPackageKids(1, 2)).toBe(9) // one place left: up to 9 kids (5-9 = one person)
    expect(maxPackageKids(3, 2)).toBe(0)
  })
  it('extra people, charged', () => {
    expect(packageExtraPeople(3, 0, silverPlus)).toBe(1)
    expect(packageExtraPeople(2, 5, silverPlus)).toBe(1) // 5 kids = one person, above the 2
    expect(packageExtraPeople(3, 0, silver)).toBe(0) // no setting: never charged (the form stops at 2)
  })
  it('says it in words', () => {
    expect(packagePeopleText(2, 4, silver)).toBe('2 people + 4 kids under 5 = 2 of 2')
    expect(packagePeopleText(1, 0, packageLimits({ includedGuests: 4 }))).toBe('1 person = 1 of 4')
    expect(packagePeopleText(3, 0, silverPlus)).toMatch(/^3 people = 3 of 4 · 1 extra × ₹300 = ₹300$/)
  })
})
