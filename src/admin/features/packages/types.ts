import type { UserRef } from '@/admin/types/api'

export type PackageTier = 'silver' | 'gold' | 'diamond' | 'platinum' | 'custom'

/** A catalogue add-on the package includes at no extra charge (as the API returns it: populated). */
export interface PackageAddon {
  /** null when the add-on was deleted from the catalogue */
  addon: { id: string; name: string; variants: { id: string; label: string; isOutOfStock?: boolean }[]; isAvailable?: boolean; isOutOfStock?: boolean } | null
  /** a size id, for add-ons with sizes (cakes) */
  variant: string | null
  quantity: number
}

/** What the form sends for one included add-on. */
export interface PackageAddonLine {
  addon: string
  variant: string | null
  quantity: number
}

/** A website package (bob-admin src/models/package.model.js). Money is paise. */
export interface CelebrationPackage {
  id: string
  name: string
  tier: PackageTier
  description: string
  /** written lines for what is not a catalogue add-on, e.g. "3 hours for 2 people" */
  inclusions: string[]
  /** catalogue add-ons included (cakes, effects, photography ...) */
  addons: PackageAddon[]
  includedGuests: number
  /** hours of theatre time, shown as "3 hours for 2 people" (null = not shown) */
  durationHours: number | null
  /** bookings of it get decoration at no extra charge */
  decorationIncluded: boolean
  /** more people than includedGuests: up to maxGuests, each above the included charged perGuestPaise */
  overflow?: { enabled: boolean; maxGuests: number | null; perGuestPaise: number } | null
  pricePaise: number
  weekendPricePaise: number
  /** empty = every theatre */
  theatres: { id: string; name: string; slug: string }[]
  badge: string
  /** Active: can be used at all (admin bookings and the website); off hides it everywhere */
  isAvailable: boolean
  /** listed on the website's Packages page (when also active); admin bookings ignore it */
  showOnWebsite: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type PackageInput = Omit<CelebrationPackage, 'id' | 'theatres' | 'addons' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'> & {
  theatres: string[]
  addons: PackageAddonLine[]
}

export interface PackageListParams {
  page?: number
  limit?: number
  sort?: string
  search?: string
  tier?: PackageTier
  isAvailable?: boolean
  showOnWebsite?: boolean
}
