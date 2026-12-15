import { z } from 'zod'
import { paiseToRupees, rupeesToPaise } from '@/admin/lib/utils/money'
import type { CelebrationPackage, PackageInput } from './types'

const rupees = (label: string) => z.number({ error: `Enter the ${label}` }).min(0, 'Cannot be negative').max(10_000_000)

/** Package form (prices in rupees). Limits mirror the backend. */
export const packageFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  tier: z.enum(['silver', 'gold', 'diamond', 'platinum', 'custom']),
  description: z.string().trim().max(500),
  inclusions: z.array(z.string()).max(30, 'At most 30 inclusions'),
  /** catalogue add-ons included; a cake needs its size */
  addons: z
    .array(z.object({ addon: z.string().min(1), variant: z.string().nullable(), quantity: z.number().int().min(1).max(20), needsSize: z.boolean() }))
    .max(20, 'At most 20 add-ons')
    .superRefine((list, ctx) => list.forEach((a, i) => {
      if (a.needsSize && !a.variant) ctx.addIssue({ code: 'custom', path: [i, 'variant'], message: 'Pick a size' })
    })),
  includedGuests: z.number({ error: 'Enter the guests' }).int('Whole number').min(1).max(500),
  /** empty (NaN) = not shown */
  durationHours: z.number().min(0.5, 'At least half an hour').max(24, 'At most 24 hours')
    .refine((h) => Number.isInteger(h * 2), 'Whole or half hours').or(z.nan()),
  decorationIncluded: z.boolean(),
  /** more people than the guests included: on / off, up to how many, the price per extra person (rupees) */
  overflowEnabled: z.boolean(),
  /** how many people above the guests included (saved as overflow.maxGuests = included + this) */
  overflowExtraPeople: z.number().or(z.nan()),
  overflowPrice: z.number().or(z.nan()),
  price: rupees('weekday price'),
  weekendPrice: rupees('weekend price'),
  allTheatres: z.boolean(),
  theatres: z.array(z.string()),
  badge: z.string().trim().max(30),
  isAvailable: z.boolean(),
  showOnWebsite: z.boolean(),
  sortOrder: z.number({ error: 'Enter a number' }).int().min(0).max(10000),
}).refine((v) => v.allTheatres || v.theatres.length > 0, { path: ['theatres'], message: 'Pick at least one theatre' })
  .superRefine((v, ctx) => {
    if (!v.overflowEnabled) return
    if (!(Number.isInteger(v.overflowExtraPeople) && v.overflowExtraPeople >= 1 && v.includedGuests + v.overflowExtraPeople <= 500)) {
      ctx.addIssue({ code: 'custom', path: ['overflowExtraPeople'], message: 'Enter how many extra people, 1 or more' })
    }
    if (!(v.overflowPrice >= 0 && v.overflowPrice <= 100_000)) ctx.addIssue({ code: 'custom', path: ['overflowPrice'], message: 'Enter the price per extra person' })
  })
  .refine((v) => v.inclusions.length > 0 || v.addons.length > 0 || v.decorationIncluded || !Number.isNaN(v.durationHours), { path: ['inclusions'], message: 'Say what the package includes' })

export type PackageFormValues = z.infer<typeof packageFormSchema>

export const PACKAGE_FORM_FIELDS = ['name', 'tier', 'description', 'inclusions', 'addons', 'includedGuests', 'durationHours', 'decorationIncluded', 'overflowExtraPeople', 'overflowPrice', 'price', 'weekendPrice', 'theatres', 'badge', 'isAvailable', 'showOnWebsite', 'sortOrder']

/** API field -> form field */
export const packageFieldMap = { pricePaise: 'price', weekendPricePaise: 'weekendPrice', 'overflow.maxGuests': 'overflowExtraPeople', 'overflow.perGuestPaise': 'overflowPrice' }

export function packageToForm(p?: CelebrationPackage): PackageFormValues {
  return {
    name: p?.name ?? '',
    tier: p?.tier ?? 'silver',
    description: p?.description ?? '',
    inclusions: p?.inclusions ?? [],
    // add-ons deleted from the catalogue since are dropped (saving removes them)
    addons: (p?.addons ?? []).filter((a) => a.addon).map((a) => ({
      addon: a.addon!.id, variant: a.variant, quantity: a.quantity, needsSize: a.addon!.variants.length > 0,
    })),
    includedGuests: p?.includedGuests ?? 2,
    durationHours: p?.durationHours ?? NaN,
    decorationIncluded: p?.decorationIncluded ?? true,
    overflowEnabled: Boolean(p?.overflow?.enabled),
    overflowExtraPeople: p?.overflow?.maxGuests && p.overflow.maxGuests > p.includedGuests ? p.overflow.maxGuests - p.includedGuests : NaN,
    overflowPrice: p?.overflow?.enabled ? Number(paiseToRupees(p.overflow.perGuestPaise)) : NaN,
    price: p ? Number(paiseToRupees(p.pricePaise)) : NaN,
    weekendPrice: p ? Number(paiseToRupees(p.weekendPricePaise)) : NaN,
    allTheatres: !p || p.theatres.length === 0,
    theatres: p?.theatres.map((t) => t.id) ?? [],
    badge: p?.badge ?? '',
    isAvailable: p?.isAvailable ?? true,
    showOnWebsite: p?.showOnWebsite ?? true,
    sortOrder: p?.sortOrder ?? 0,
  }
}

export function formToPackage(v: PackageFormValues): PackageInput {
  return {
    name: v.name,
    tier: v.tier,
    description: v.description,
    inclusions: v.inclusions,
    addons: v.addons.map(({ addon, variant, quantity }) => ({ addon, variant, quantity })),
    includedGuests: v.includedGuests,
    durationHours: Number.isNaN(v.durationHours) ? null : v.durationHours,
    decorationIncluded: v.decorationIncluded,
    overflow: v.overflowEnabled
      ? { enabled: true, maxGuests: v.includedGuests + v.overflowExtraPeople, perGuestPaise: rupeesToPaise(v.overflowPrice) ?? 0 }
      : { enabled: false, maxGuests: null, perGuestPaise: 0 },
    pricePaise: rupeesToPaise(v.price) ?? 0,
    weekendPricePaise: rupeesToPaise(v.weekendPrice) ?? 0,
    theatres: v.allTheatres ? [] : v.theatres,
    badge: v.badge,
    isAvailable: v.isAvailable,
    showOnWebsite: v.showOnWebsite,
    sortOrder: v.sortOrder,
  }
}
