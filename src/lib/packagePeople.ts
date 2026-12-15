import { countedFromCounters, type KidsRule } from '@/lib/guestCount'

/*
 * A package's people. People are counted like every booking (src/lib/guestCount.ts: kids under the age
 * in Settings, every few of them count as one). A package includes some people; it may take more (its "More people than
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

/** People above the included (charged), for `people` (the age and above) and `kids` under it. */
export function packageExtraPeople(people: number, kids: number, limits: PackageLimits, rule: KidsRule): number {
  const counted = countedFromCounters(people, kids, rule)
  return limits.perExtraPaise > 0 || limits.max > limits.included ? Math.max(0, Math.min(counted, limits.max) - limits.included) : 0
}

