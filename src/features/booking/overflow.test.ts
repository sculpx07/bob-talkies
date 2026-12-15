import { describe, expect, it } from 'vitest'
import { fitsGuests, listedUpTo } from './overflow'

const delight = { capacityMin: 2, capacityMax: 4, includedGuests: 2 }

describe('theatre list: up to the guests the price covers', () => {
  it('Delight (2-4, 2 included) is listed for 2, not 3', () => {
    expect(listedUpTo(delight)).toBe(2)
    expect(fitsGuests(delight, 2)).toBe(true)
    expect(fitsGuests(delight, 3)).toBe(false)
    expect(fitsGuests(delight, 1)).toBe(false)
  })
  it('never below the minimum', () => {
    expect(listedUpTo({ capacityMin: 4, includedGuests: 2 })).toBe(4)
  })
})
