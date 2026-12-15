import { describe, expect, it } from 'vitest'
import { fitsGuests, guestRangeLabel } from './capacity'

const delight = { capacityMin: 2, capacityMax: 4 }

describe('theatre list: min to max guests', () => {
  it('Delight (2-4) is listed for 2, 3 and 4', () => {
    expect([1, 2, 3, 4, 5].map((g) => fitsGuests(delight, g))).toEqual([false, true, true, true, false])
  })
  it('labels the range', () => {
    expect(guestRangeLabel(delight)).toBe('For 2–4 guests')
    expect(guestRangeLabel({ capacityMin: 2, capacityMax: 2 })).toBe('For 2 guests')
  })
})
