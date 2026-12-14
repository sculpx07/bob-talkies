import { z } from 'zod'
import { rupeesToPaise } from '@/admin/lib/utils/money'
import type { ManualDiscountInput, ManualDiscountType } from './types'

/*
 * Staff instant discount on a manual booking (bookings.discount permission).
 * The form keeps a draft (amount in rupees or %); the API takes { type, value }
 * with value in paise for a flat discount (bob-admin src/utils/manualDiscount.js).
 */

export const MANUAL_DISCOUNT_TYPES: { value: ManualDiscountType; label: string }[] = [
  { value: 'percent', label: '% off' },
  { value: 'flat', label: '₹ off' },
]

export interface DiscountDraft {
  enabled: boolean
  type: ManualDiscountType
  /** % for 'percent', rupees for 'flat'; NaN while empty */
  amount: number
  reason: string
}

export const EMPTY_DISCOUNT: DiscountDraft = { enabled: false, type: 'percent', amount: Number.NaN, reason: '' }

/** Form rules: only checked while the discount is switched on. */
export const discountDraftSchema = z
  .object({
    enabled: z.boolean(),
    type: z.enum(['percent', 'flat']),
    // NaN while the box is empty: zod 4 rejects NaN for z.number(), which silently blocked every
    // booking with the discount switched off (the form never submitted). Checked below, only when on.
    amount: z.number().or(z.nan()),
    reason: z.string().trim().max(200),
  })
  .superRefine((d, ctx) => {
    if (!d.enabled) return
    if (!(d.amount > 0)) ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Enter the discount' })
    else if (d.type === 'percent' && d.amount > 100) ctx.addIssue({ code: 'custom', path: ['amount'], message: 'At most 100%' })
    if (d.reason.length < 3) ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Say why the discount is given' })
  })

/** What the quote needs: nothing until a usable amount is typed. */
export function discountForQuote(d: DiscountDraft): Omit<ManualDiscountInput, 'reason'> | undefined {
  if (!d.enabled || !(d.amount > 0) || (d.type === 'percent' && d.amount > 100)) return undefined
  const value = d.type === 'percent' ? d.amount : rupeesToPaise(d.amount)
  return value ? { type: d.type, value } : undefined
}

/** What the booking needs: the quote's discount plus the reason. */
export function discountForBooking(d: DiscountDraft): ManualDiscountInput | undefined {
  const priced = discountForQuote(d)
  return priced && { ...priced, reason: d.reason.trim() }
}
