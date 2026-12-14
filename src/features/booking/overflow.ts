import { formatINR } from '@/lib/utils/currency'

/*
 * Guests above the seating. A theatre configured with 40 seats can still host a celebration of up
 * to 80 guests: guests 41–80 stand/share and pay a flat extra per head. Seating capacity itself is
 * never changed; this only widens what can be booked. All screens read these helpers so the limit,
 * the filtering and the amount shown stay the same everywhere.
 */

/** the seating capacity this rule applies to */
export const OVERFLOW_SEATING = 40
/** the most guests one booking can hold */
export const OVERFLOW_MAX_GUESTS = 80
/** ₹200 per guest above the seating, in paise */
export const OVERFLOW_PER_GUEST_PAISE = 200 * 100

type CapacityLike = { capacityMin: number; capacityMax: number }

/** does this theatre take the 41–80 guest overflow? (configured seating of exactly 40) */
export const hasOverflow = (t: Pick<CapacityLike, 'capacityMax'>) => t.capacityMax === OVERFLOW_SEATING

/** the most guests that can be booked here: the seating, or 80 for an overflow theatre */
export const bookableMax = (t: Pick<CapacityLike, 'capacityMax'>) => (hasOverflow(t) ? OVERFLOW_MAX_GUESTS : t.capacityMax)

/** can this theatre take a group of `guests`? (the seating limit is only widened for overflow theatres) */
export const fitsGuests = (t: CapacityLike, guests: number) => t.capacityMin <= guests && bookableMax(t) >= guests

/** guests above the seating, for a theatre that takes overflow */
export const overflowGuests = (t: Pick<CapacityLike, 'capacityMax'>, guests: number) =>
  hasOverflow(t) ? Math.max(0, Math.min(guests, OVERFLOW_MAX_GUESTS) - OVERFLOW_SEATING) : 0

export const overflowChargePaise = (t: Pick<CapacityLike, 'capacityMax'>, guests: number) =>
  overflowGuests(t, guests) * OVERFLOW_PER_GUEST_PAISE

/** "20 guests above 40 × ₹200 = ₹4,000" */
export function overflowBreakdown(t: Pick<CapacityLike, 'capacityMax'>, guests: number): string | null {
  const n = overflowGuests(t, guests)
  if (n === 0) return null
  return `${n} guest${n === 1 ? '' : 's'} above ${OVERFLOW_SEATING} × ${formatINR(OVERFLOW_PER_GUEST_PAISE)} = ${formatINR(n * OVERFLOW_PER_GUEST_PAISE)}`
}
