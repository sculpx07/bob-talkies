import type { CelebrationPackage } from './types'

/** No theatres listed = bookable in every theatre (same rule as bob-admin services/packagePricing.js). */
export const isPackageAtTheatre = (pkg: CelebrationPackage, theatreId: string) =>
  !pkg.theatres.length || pkg.theatres.some((t) => t.id === theatreId)

/** "Vanilla Cake (Half kg)", "2 × Fog Effects": an included add-on as words (null when deleted from the catalogue). */
export function packageAddonText(a: CelebrationPackage['addons'][number]): string | null {
  if (!a.addon) return null
  const size = a.variant ? a.addon.variants.find((v) => v.id === a.variant)?.label : null
  const name = size ? `${a.addon.name} (${size})` : a.addon.name
  return a.quantity > 1 ? `${a.quantity} × ${name}` : name
}

/** "3 hours for 2 people" (bob-admin constants/package.js packageDurationText) */
export function packageDurationText(hours: number | null | undefined, guests: number): string | null {
  if (!hours) return null
  return `${hours} ${hours === 1 ? 'hour' : 'hours'} for ${guests} ${guests === 1 ? 'person' : 'people'}`
}

/**
 * Everything a package includes, as the website lists it, built from its settings (same order as
 * bob-admin packageIncludes): duration, decoration, the written items, then the add-ons.
 */
export const packageItems = (pkg: CelebrationPackage): string[] => [
  ...[packageDurationText(pkg.durationHours, pkg.includedGuests)].filter((t): t is string => Boolean(t)),
  ...(pkg.decorationIncluded ? ['Decoration'] : []),
  ...pkg.inclusions,
  ...pkg.addons.map(packageAddonText).filter((t): t is string => Boolean(t)),
]

/** One add-on a package includes, as the booking form shows it (locked, no charge). */
export interface IncludedAddon {
  addon: string
  variant: string | null
  quantity: number
  /** "Vanilla Cake (Half kg)" */
  name: string
}

/** The package's add-ons for the booking form (ones deleted from the catalogue are left out, as in pricing). */
export const includedAddonsOf = (pkg: CelebrationPackage | undefined): IncludedAddon[] =>
  (pkg?.addons ?? []).flatMap((a) => {
    if (!a.addon) return []
    const size = a.variant ? a.addon.variants.find((v) => v.id === a.variant)?.label : null
    return [{ addon: a.addon.id, variant: a.variant, quantity: a.quantity, name: size ? `${a.addon.name} (${size})` : a.addon.name }]
  })
