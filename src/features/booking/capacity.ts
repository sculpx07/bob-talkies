import { formatINR } from '@/lib/utils/currency'

/*
 * Guests and a theatre: the weekday / weekend price covers its minimum guests; each guest above
 * it, up to the maximum, pays the extra-guest price (extra guests allowed = max - min). A slot
 * can set its own min, max and extra-guest price (e.g. the Vibe Hall's 3-hour party). A theatre
 * is listed for groups from its min to its max. A package works the same way: it covers its
 * included people, and people above that, up to its maximum, pay its extra-person price.
 * The server checks and prices everything; these helpers only show it.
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

/** guests above what the price covers, up to the max (charged each) */
export const extraGuestsFor = (counted: number, covered: number, max: number) => Math.max(0, Math.min(counted, max) - covered)

/**
 * "Price covers 2 guests · 2 extra guests × ₹200 = ₹400", or "Price covers 2 guests" (no extra yet);
 * with no extra-guest price, "Price covers up to 40 guests".
 */
export function extraChargeText(counted: number, covered: number, max: number, perPaise: number, unit: 'guest' | 'person' = 'guest'): string {
  const word = (k: number) => (unit === 'person' ? (k === 1 ? 'person' : 'people') : k === 1 ? 'guest' : 'guests')
  if (!(perPaise > 0)) return `Price covers up to ${max} ${word(max)}`
  const n = extraGuestsFor(counted, covered, max)
  const base = `Price covers ${covered} ${word(covered)}`
  return n ? `${base} · ${n} extra ${word(n)} × ${formatINR(perPaise)} = ${formatINR(n * perPaise)}` : base
}
