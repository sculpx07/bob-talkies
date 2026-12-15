import { describe, expect, it } from 'vitest'
import { packageMoreGuests, theatreMoreGuests } from './moreGuests'
import { packageLimits } from './packagePeople'

describe('more guests than the maximum (asked first)', () => {
  it('a theatre: only when its limit is above the maximum', () => {
    expect(theatreMoreGuests({ overflow: { maxGuests: 8, perGuestPaise: 10000 } }, 6)).toEqual({ baseMax: 6, upTo: 8, perGuestPaise: 10000 })
    expect(theatreMoreGuests({ overflow: { maxGuests: 6, perGuestPaise: 10000 } }, 6)).toBeNull()
    expect(theatreMoreGuests({ overflow: null }, 6)).toBeNull()
  })
  it('a package: above the people it includes', () => {
    expect(packageMoreGuests(packageLimits({ includedGuests: 2, overflow: { enabled: true, maxGuests: 4, perGuestPaise: 30000 } })))
      .toEqual({ baseMax: 2, upTo: 4, perGuestPaise: 30000 })
    expect(packageMoreGuests(packageLimits({ includedGuests: 2 }))).toBeNull()
  })
})
