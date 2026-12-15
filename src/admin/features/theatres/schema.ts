import { z } from 'zod'
import { LOCATIONS } from '@/admin/constants/catalog'
import { paiseToRupees, rupeesToPaise } from '@/admin/lib/utils/money'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import type { AdvanceInput, AdvanceMode, Theatre, TheatreInput } from './types'

const num = (label: string) => z.number({ error: `Enter ${label}` }).finite({ error: `Enter ${label}` })
const guests = (label: string) => num(label).int('Whole number').min(1, 'At least 1').max(500, 'At most 500')
const rupees = (label: string) => num(label).min(0, 'Cannot be negative').max(10_000_000, 'Too large')
const text = (max: number) => z.string().trim().max(max, `At most ${max} characters`)

/** The theatre form. Prices are entered in rupees and sent as paise. Rules mirror the backend. */
export const theatreFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    slug: z.string().trim().toLowerCase().max(100).refine((v) => !v || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), 'Use a-z, 0-9 and single dashes'),
    tagline: text(150),
    description: text(2000),
    capacityMin: guests('the minimum guests'),
    capacityMax: guests('the maximum guests'),
    includedGuests: guests('the included guests'),
    screenSize: text(50),
    resolution: text(50),
    soundSystem: text(100),
    seatingType: text(100),
    facilities: z.array(z.string()).max(50),
    suitableFor: z.array(z.string()).max(30),
    weekdayPrice: rupees('a weekday price'),
    weekendPrice: rupees('a weekend price'),
    extraGuestPrice: rupees('an extra guest price'),
    /** more guests than the maximum: on / off, up to how many, the price per guest above the maximum */
    overflowEnabled: z.boolean(),
    overflowMaxGuests: z.number().or(z.nan()),
    overflowPrice: z.number().or(z.nan()),
    durationNote: text(100),
    advanceMode: z.enum(['default', 'percent', 'fixed']),
    /** used when advanceMode is "percent" (empty fields are NaN) */
    advancePercent: z.number().or(z.nan()),
    /** rupees, used when advanceMode is "fixed" */
    advanceAmount: z.number().or(z.nan()),
    videoUrl: z.string().trim().refine((v) => !v || /^https?:\/\/\S+$/.test(v), 'Enter a full URL starting with http'),
    seoTitle: text(SEO_TITLE_MAX),
    seoDescription: text(SEO_DESCRIPTION_MAX),
    ogImage: z.string().trim().refine((v) => !v || /^https?:\/\/\S+$/.test(v), 'Enter a full URL starting with http'),
    currentOffer: z.string(),
    locationId: z.string(),
    sortOrder: z.number({ error: 'Enter a number' }).int().min(0).max(10000),
    isActive: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.capacityMin > v.capacityMax) ctx.addIssue({ code: 'custom', path: ['capacityMin'], message: 'Cannot be more than the maximum' })
    if (v.includedGuests > v.capacityMax) ctx.addIssue({ code: 'custom', path: ['includedGuests'], message: 'Cannot be more than the maximum' })
    if (v.overflowEnabled) {
      if (!(Number.isInteger(v.overflowMaxGuests) && v.overflowMaxGuests > v.capacityMax && v.overflowMaxGuests <= 1000)) {
        ctx.addIssue({ code: 'custom', path: ['overflowMaxGuests'], message: `Enter a whole number above the maximum guests (${v.capacityMax})` })
      }
      if (!(v.overflowPrice >= 0 && v.overflowPrice <= 100_000)) ctx.addIssue({ code: 'custom', path: ['overflowPrice'], message: 'Enter the price per extra guest' })
    }
    if (v.advanceMode === 'percent' && !(Number.isInteger(v.advancePercent) && v.advancePercent >= 1 && v.advancePercent <= 100)) {
      ctx.addIssue({ code: 'custom', path: ['advancePercent'], message: 'Enter a whole percentage from 1 to 100' })
    }
    if (v.advanceMode === 'fixed' && !(v.advanceAmount >= 1 && v.advanceAmount <= 1_000_000)) {
      ctx.addIssue({ code: 'custom', path: ['advanceAmount'], message: 'Enter an amount from ₹1 to ₹10,00,000' })
    }
  })

export type TheatreFormValues = z.infer<typeof theatreFormSchema>

/** Form field names, for mapping backend errors onto them. */
export const THEATRE_FORM_FIELDS = Object.keys(theatreFormSchema.shape) as Array<keyof TheatreFormValues>

/** Backend field -> form field, where they differ. */
export const THEATRE_FIELD_MAP = {
  weekdayPricePaise: 'weekdayPrice',
  weekendPricePaise: 'weekendPrice',
  extraGuestPricePaise: 'extraGuestPrice',
  'overflow.maxGuests': 'overflowMaxGuests',
  'overflow.perGuestPaise': 'overflowPrice',
  'advance.percent': 'advancePercent',
  'advance.amountPaise': 'advanceAmount',
} as const

export const emptyTheatreForm: TheatreFormValues = {
  name: '', slug: '', tagline: '', description: '',
  capacityMin: 2, capacityMax: 4, includedGuests: 2,
  screenSize: '', resolution: '4K', soundSystem: '', seatingType: '',
  facilities: [], suitableFor: [],
  weekdayPrice: NaN, weekendPrice: NaN, extraGuestPrice: 0,
  overflowEnabled: false, overflowMaxGuests: NaN, overflowPrice: NaN,
  durationNote: '', advanceMode: 'default', advancePercent: NaN, advanceAmount: NaN, videoUrl: '',
  seoTitle: '', seoDescription: '', ogImage: '', currentOffer: '', locationId: LOCATIONS[0].id,
  sortOrder: 0, isActive: true,
}

export function theatreToForm(t: Theatre): TheatreFormValues {
  return {
    name: t.name, slug: t.slug, tagline: t.tagline, description: t.description,
    capacityMin: t.capacityMin, capacityMax: t.capacityMax, includedGuests: t.includedGuests,
    screenSize: t.screenSize, resolution: t.resolution, soundSystem: t.soundSystem, seatingType: t.seatingType,
    facilities: t.facilities, suitableFor: t.suitableFor,
    weekdayPrice: Number(paiseToRupees(t.weekdayPricePaise)),
    weekendPrice: Number(paiseToRupees(t.weekendPricePaise)),
    extraGuestPrice: Number(paiseToRupees(t.extraGuestPricePaise)),
    overflowEnabled: Boolean(t.overflow?.enabled),
    overflowMaxGuests: t.overflow?.maxGuests ?? NaN,
    overflowPrice: t.overflow?.enabled ? Number(paiseToRupees(t.overflow.perGuestPaise)) : NaN,
    durationNote: t.durationNote,
    advanceMode: (t.advance?.mode ?? 'default') as AdvanceMode,
    advancePercent: t.advance?.percent ?? NaN,
    advanceAmount: t.advance?.amountPaise ? Number(paiseToRupees(t.advance.amountPaise)) : NaN,
    videoUrl: t.videoUrl,
    seoTitle: t.seoTitle ?? '', seoDescription: t.seoDescription ?? '', ogImage: t.ogImage ?? '',
    currentOffer: t.currentOffer, locationId: t.locationId,
    sortOrder: t.sortOrder, isActive: t.isActive,
  }
}

export function formToTheatreInput(v: TheatreFormValues): Partial<TheatreInput> {
  const { weekdayPrice, weekendPrice, extraGuestPrice, slug, advanceMode, advancePercent, advanceAmount, overflowEnabled, overflowMaxGuests, overflowPrice, ...rest } = v
  return {
    ...rest,
    advance: toAdvanceInput(advanceMode, advancePercent, advanceAmount),
    ...(slug && { slug }), // empty = let the backend make one from the name
    weekdayPricePaise: rupeesToPaise(weekdayPrice) ?? 0,
    weekendPricePaise: rupeesToPaise(weekendPrice) ?? 0,
    extraGuestPricePaise: rupeesToPaise(extraGuestPrice) ?? 0,
    overflow: overflowEnabled
      ? { enabled: true, maxGuests: overflowMaxGuests, perGuestPaise: rupeesToPaise(overflowPrice) ?? 0 }
      : { enabled: false, maxGuests: null, perGuestPaise: 0 },
  }
}

/** Only the chosen mode's value is sent; the backend clears the other. */
function toAdvanceInput(mode: AdvanceMode, percent: number, rupees: number): AdvanceInput {
  if (mode === 'percent') return { mode, percent }
  if (mode === 'fixed') return { mode, amountPaise: rupeesToPaise(rupees) ?? 0 }
  return { mode }
}
