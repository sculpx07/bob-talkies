import { usePackages } from '@/features/catalog/api'
import type { Package } from '@/schemas/package'

/*
 * The package being booked, and what it brings (from GET /public/packages, the website's list:
 * active packages that are shown on the website).
 */

/** The package by id; undefined while loading, null when it is not (or no longer) on the website. */
export function usePackageById(id: string): Package | null | undefined {
  const { data, isLoading } = usePackages()
  if (isLoading) return undefined
  return data?.find((p) => p.id === id && p.isAvailable) ?? null
}

/** Saturday and Sunday use the weekend price (as bob-admin isWeekend). */
export function isWeekendDate(date: string | null): boolean {
  if (!date) return false
  const day = new Date(`${date}T12:00:00Z`).getUTCDay()
  return day === 0 || day === 6
}

export const packagePriceOn = (pkg: Package, date: string | null) => (isWeekendDate(date) ? pkg.weekendPricePaise : pkg.pricePaise)

/** A package's theatres are listed by website id ("th-<slug>"); none means every theatre. */
export const packageTheatreIds = (pkg: Package) => new Set(pkg.theatreIds)

/** How many of each add-on the package includes, by website add-on id. */
export function includedCounts(pkg: Package | null | undefined): Map<string, number> {
  return new Map((pkg?.addons ?? []).map((a) => [a.id, a.quantity]))
}


/** Where "Book this package" goes; a theatre page passes its theatre to preselect it. */
export const packageBookingPath = (packageId: string, theatreId?: string | null) =>
  `/book/package/${encodeURIComponent(packageId)}${theatreId ? `?theatre=${encodeURIComponent(theatreId)}` : ''}`
