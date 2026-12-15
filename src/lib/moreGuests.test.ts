import { describe, expect, it } from 'vitest'
import { moreGuestsCount, moreGuestsPaise, packageMoreGuests, theatreMoreGuests } from './moreGuests'
import { packageLimits } from './packagePeople'

describe('more guests than the maximum (asked first)', () => {
  it('a theatre: its extra guests on top of the maximum', () => {
    expect(theatreMoreGuests({ overflow: { extraGuests: 2, perGuestPaise: 10000 } }, 4)).toEqual({ baseMax: 4, upTo: 6, perGuestPaise: 10000 })
    expect(theatreMoreGuests({ overflow: { extraGuests: 2, perGuestPaise: 10000, enabled: false } }, 4)).toBeNull()
    expect(theatreMoreGuests({ overflow: null }, 6)).toBeNull()
  })
  it('a slot can set its own number (Vibe Hall: party 20 + 20 extra, full hall none)', () => {
    const vibe = { overflow: { extraGuests: 20, perGuestPaise: 30000 } }
    expect(theatreMoreGuests(vibe, 40, { extraGuests: 0 })).toBeNull()
    const party = theatreMoreGuests(vibe, 20, { extraGuests: null })
    expect(party?.upTo).toBe(40)
    expect([20, 21, 40, 45].map((g) => moreGuestsCount(party, g))).toEqual([0, 1, 20, 20])
    expect(moreGuestsPaise(party, 30)).toBe(300000)
    expect(moreGuestsPaise(null, 30)).toBe(0)
  })
  it('a package: above the people it includes', () => {
    expect(packageMoreGuests(packageLimits({ includedGuests: 2, overflow: { enabled: true, maxGuests: 4, perGuestPaise: 30000 } })))
      .toEqual({ baseMax: 2, upTo: 4, perGuestPaise: 30000 })
    expect(packageMoreGuests(packageLimits({ includedGuests: 2 }))).toBeNull()
  })
})
