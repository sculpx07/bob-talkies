/*
 * A package's people (counted like every booking: src/lib/guestCount.ts). The package price covers
 * its included people; above that, up to its maximum (Admin → Packages → "Maximum people"), each
 * person pays its extra-person price. Used by the admin's New booking and the website's package booking.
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

