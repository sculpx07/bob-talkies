import type { CelebrationPackage } from './types'

/** No theatres listed = bookable in every theatre (same rule as bob-admin services/packagePricing.js). */
export const isPackageAtTheatre = (pkg: CelebrationPackage, theatreId: string) =>
  !pkg.theatres.length || pkg.theatres.some((t) => t.id === theatreId)
