import { describe, expect, it } from 'vitest'
import { extraChargeText, extraGuestsFor, fitsGuests, guestRangeLabel } from './capacity'

const delight = { capacityMin: 2, capacityMax: 4 }

describe('theatre guests: the price covers the minimum, extra guests up to the max', () => {
  it('Delight (2-4) is listed for 2, 3 and 4', () => {
    expect([1, 2, 3, 4, 5].map((g) => fitsGuests(delight, g))).toEqual([false, true, true, true, false])
    expect(guestRangeLabel(delight)).toBe('For 2–4 guests')
  })
  it('charges each guest above the minimum', () => {
    expect([2, 3, 4, 6].map((g) => extraGuestsFor(g, 2, 4))).toEqual([0, 1, 2, 2])
    expect(extraChargeText(4, 2, 4, 20000)).toBe('Price covers 2 guests · 2 extra guests × ₹200 = ₹400')
    expect(extraChargeText(2, 2, 4, 20000)).toBe('Price covers 2 guests')
    expect(extraChargeText(30, 1, 40, 0)).toBe('Price covers up to 40 guests') // no extra price (Vibe Hall full hall)
  })
})
