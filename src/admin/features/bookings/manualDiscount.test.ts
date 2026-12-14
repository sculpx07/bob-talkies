import { describe, expect, it } from 'vitest'
import { discountDraftSchema, EMPTY_DISCOUNT } from './manualDiscount'

describe('instant discount draft', () => {
  it('switched off (the usual case) never blocks saving a booking', () => {
    expect(discountDraftSchema.safeParse(EMPTY_DISCOUNT).success).toBe(true)
  })
  it('switched on: needs an amount and a reason', () => {
    const r = discountDraftSchema.safeParse({ ...EMPTY_DISCOUNT, enabled: true })
    expect(r.success).toBe(false)
    expect(r.error?.issues.map((i) => i.path.join('.')).sort()).toEqual(['amount', 'reason'])
    expect(discountDraftSchema.safeParse({ enabled: true, type: 'percent', amount: 10, reason: 'Regular guest' }).success).toBe(true)
  })
})
