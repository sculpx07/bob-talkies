import { formatINR } from '@/lib/utils/currency'

/*
 * Guests above the seats. A theatre can take more guests than its seats (capacityMax), up to a
 * most, each guest above the seats paying a set amount: Admin → Theatres → edit → "More guests
 * than capacity", sent with the theatre as `overflow`. The server checks and prices it; these
 * helpers only show it, so every screen says the same thing. Without the setting the seats are
 * the limit.
 */

type CapacityLike = {
  capacityMin: number
  capacityMax: number
  /** guests the price covers */
  includedGuests: number
  /** null / missing: the seats are the limit */
  overflow?: { maxGuests: number; perGuestPaise: number } | null
}

/** does this theatre take more guests than its seats? */
export const hasOverflow = (t: Pick<CapacityLike, 'capacityMax' | 'overflow'>) => Boolean(t.overflow && t.overflow.maxGuests > t.capacityMax)

/** the most guests that can be booked here: the seats, or the theatre's overflow limit */
export const bookableMax = (t: Pick<CapacityLike, 'capacityMax' | 'overflow'>) => (hasOverflow(t) ? t.overflow!.maxGuests : t.capacityMax)

/**
 * The biggest group a theatre is listed for before the booking (home, guests, date, theatre):
 * the guests its price covers. Extra guests (charged, up to its maximum) and more than the
 * maximum (moreGuests.tsx) are added inside the booking, on the details step.
 */
export const listedUpTo = (t: Pick<CapacityLike, 'capacityMin' | 'includedGuests'>) => Math.max(t.capacityMin, t.includedGuests)

/** "For 2 guests" / "For 4–6 guests": the groups a theatre is listed for */
export function guestRangeLabel(t: Pick<CapacityLike, 'capacityMin' | 'includedGuests'>): string {
  const top = listedUpTo(t)
  return top === t.capacityMin ? `For ${top} ${top === 1 ? 'guest' : 'guests'}` : `For ${t.capacityMin}–${top} guests`
}

/** is this theatre listed for a group of `guests`? (its minimum up to the guests its price covers) */
export const fitsGuests = (t: Pick<CapacityLike, 'capacityMin' | 'includedGuests'>, guests: number) => t.capacityMin <= guests && listedUpTo(t) >= guests

/** guests above the seats */
export const overflowGuests = (t: Pick<CapacityLike, 'capacityMax' | 'overflow'>, guests: number) =>
  hasOverflow(t) ? Math.max(0, Math.min(guests, bookableMax(t)) - t.capacityMax) : 0

/** what one guest above the seats costs (0 without the setting) */
export const overflowPerGuestPaise = (t: Pick<CapacityLike, 'capacityMax' | 'overflow'>) => (hasOverflow(t) ? t.overflow!.perGuestPaise : 0)

export const overflowChargePaise = (t: Pick<CapacityLike, 'capacityMax' | 'overflow'>, guests: number) =>
  overflowGuests(t, guests) * overflowPerGuestPaise(t)

/** "20 guests above 40 × ₹200 = ₹4,000" */
export function overflowBreakdown(t: Pick<CapacityLike, 'capacityMax' | 'overflow'>, guests: number): string | null {
  const n = overflowGuests(t, guests)
  if (n === 0) return null
  const each = overflowPerGuestPaise(t)
  return `${n} guest${n === 1 ? '' : 's'} above ${t.capacityMax} × ${formatINR(each)} = ${formatINR(n * each)}`
}
