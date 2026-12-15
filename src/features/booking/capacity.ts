/*
 * Guests and a theatre: the weekday / weekend price covers its min to max guests (a slot can set
 * its own, e.g. the Vibe Hall's 3-hour party). A theatre is listed for groups in that range.
 * Above the max, a theatre may take more guests at a set price each ("More guests than the
 * maximum"); that is asked inside the booking (lib/moreGuests.ts). The server checks and prices
 * everything; these helpers only show it.
 */

type CapacityLike = { capacityMin: number; capacityMax: number }

/** is this theatre listed for a group of `guests`? (its min to max) */
export const fitsGuests = (t: CapacityLike, guests: number) => t.capacityMin <= guests && guests <= t.capacityMax

/** "For 2 guests" / "For 2–4 guests" */
export function guestRangeLabel(t: CapacityLike): string {
  return t.capacityMin === t.capacityMax
    ? `For ${t.capacityMax} ${t.capacityMax === 1 ? 'guest' : 'guests'}`
    : `For ${t.capacityMin}–${t.capacityMax} guests`
}
