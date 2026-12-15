import { formatINR } from '@/lib/utils/currency'
import { countedFromCounters, KIDS_RULE } from '@/lib/guestCount'

/*
 * A package's people. People are counted like every booking (src/lib/guestCount.ts: kids under 5,
 * every 5 count as one). A package includes some people; it may take more (its "More people than
 * the guests included" setting), each extra person charged; never more than its most. Used by the
 * admin's New booking and the website's package booking.
 */

/** What a package allows: people included, the most people, and the price of each one above the included. */
export interface PackageLimits {
  included: number
  max: number
  /** 0 when the package takes no extra people */
  perExtraPaise: number
}

/** The limits of a package (admin or website shape): `overflow` only counts when it is above the included. */
export function packageLimits(pkg: {
  includedGuests: number
  overflow?: { enabled?: boolean; maxGuests: number | null; perGuestPaise: number } | null
}): PackageLimits {
  const o = pkg.overflow
  const extra = o && o.enabled !== false && o.maxGuests && o.maxGuests > pkg.includedGuests ? o : null
  return { included: pkg.includedGuests, max: extra ? extra.maxGuests! : pkg.includedGuests, perExtraPaise: extra ? extra.perGuestPaise : 0 }
}

/** People above the included (charged), for `people` aged 5+ and `kids` under 5. */
export function packageExtraPeople(people: number, kids: number, limits: PackageLimits): number {
  const counted = countedFromCounters(people, kids)
  return limits.perExtraPaise > 0 || limits.max > limits.included ? Math.max(0, Math.min(counted, limits.max) - limits.included) : 0
}

/** "2 people + 4 kids under 5 = 2 of 2", or "... = 3 of 4 · 1 extra × ₹300 = ₹300", for the forms. */
export function packagePeopleText(people: number, kids: number, limits: PackageLimits): string {
  const counted = countedFromCounters(people, kids)
  const kidsPart = kids ? ` + ${kids} ${kids === 1 ? 'kid' : 'kids'} under ${KIDS_RULE.UNDER_AGE}` : ''
  const extra = packageExtraPeople(people, kids, limits)
  const extraPart = extra ? ` · ${extra} extra × ${formatINR(limits.perExtraPaise)} = ${formatINR(extra * limits.perExtraPaise)}` : ''
  return `${people} ${people === 1 ? 'person' : 'people'}${kidsPart} = ${counted} of ${limits.max}${extraPart}`
}
