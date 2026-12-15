import { describe, expect, it } from 'vitest'
import { packageExtraPeople, packageLimits } from './packagePeople'
import { DEFAULT_KIDS_RULE as rule } from './guestCount'
import { countedGuests as packagePeople, maxKidsFor as maxPackageKids } from './guestCount'

const silver = packageLimits({ includedGuests: 2 })
const silverPlus = packageLimits({ includedGuests: 2, overflow: { enabled: true, maxGuests: 4, perGuestPaise: 30000 } })

describe('package people (kids under 5: every full 5 count as one)', () => {
  it('counts people', () => {
    expect(packagePeople(6, 4, rule)).toBe(2) // 2 people + 4 kids
    expect(packagePeople(6, 5, rule)).toBe(2) // 1 person + 5 kids
    expect(packagePeople(12, 10, rule)).toBe(4) // 2 people + 10 kids
    expect(packagePeople(3, 0, rule)).toBe(3)
  })
  it('the limits: included, most, extra price', () => {
    expect(silver).toEqual({ included: 2, max: 2, perExtraPaise: 0 })
    expect(silverPlus).toEqual({ included: 2, max: 4, perExtraPaise: 30000 })
    expect(packageLimits({ includedGuests: 2, overflow: { enabled: false, maxGuests: 4, perGuestPaise: 30000 } })).toEqual(silver)
    expect(packageLimits({ includedGuests: 2, overflow: { enabled: true, maxGuests: 2, perGuestPaise: 30000 } })).toEqual(silver)
  })
  it('the most kids that still fit', () => {
    expect(maxPackageKids(2, 2, rule)).toBe(4) // full: kids up to 4 are free
    expect(maxPackageKids(1, 2, rule)).toBe(9) // one place left: up to 9 kids (5-9 = one person)
    expect(maxPackageKids(3, 2, rule)).toBe(0)
  })
  it('extra people, charged', () => {
    expect(packageExtraPeople(3, 0, silverPlus, rule)).toBe(1)
    expect(packageExtraPeople(2, 5, silverPlus, rule)).toBe(1) // 5 kids = one person, above the 2
    expect(packageExtraPeople(3, 0, silver, rule)).toBe(0) // no setting: never charged (the form stops at 2)
  })
})
