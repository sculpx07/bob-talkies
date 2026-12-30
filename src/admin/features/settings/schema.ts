import { z } from 'zod'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import { paiseToRupees, rupeesToPaise } from '@/admin/lib/utils/money'
import type { SettingChange, Settings, SettingsPatch, SettingsSection } from './types'

/** Sections on the main Settings tab. */
export const SETTINGS_SECTIONS = ['pricing', 'booking', 'contact', 'reviews', 'loyalty', 'rewards'] as const satisfies SettingsSection[]
/** Sections on the Website tab (tags, SEO, offer strip). */
export const WEBSITE_SECTIONS = ['tracking', 'seo', 'promo', 'consent'] as const satisfies SettingsSection[]

/** Settings → Contact can hold this many phone numbers (bob-admin CONTACT_LIMITS). */
export const MAX_PHONES = 6

/** an https link, or empty for none (mirrors the backend) */
const optionalUrl = z.string().trim().max(500).refine((v) => v === '' || /^https:\/\/\S+$/i.test(v), 'An https:// link, or leave empty')
/** an ID in the given format, or empty to switch the tag off */
const tagId = (re: RegExp, example: string) => z.string().trim().refine((v) => v === '' || re.test(v), `Format: ${example}`)

const whole = (min: number, max: number, label: string) =>
  z.number({ error: `Enter ${label}` }).int('Whole number').min(min, `At least ${min}`).max(max, `At most ${max}`)

/** Settings form (decoration price in rupees). Limits mirror the backend. */
export const settingsFormSchema = z.object({
  pricing: z.object({
    gstPercent: z.number({ error: 'Enter GST %' }).min(0, 'At least 0').max(100, 'At most 100')
      .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9, 'At most 2 decimal places'),
    pricesIncludeGst: z.boolean(),
    advancePercent: whole(1, 100, 'the advance %'),
    allowFullPayment: z.boolean(),
    decorationPrice: z.number({ error: 'Enter a price' }).min(0, 'Cannot be negative').max(1_000_000),
  }),
  booking: z.object({
    slotHoldMinutes: whole(1, 60, 'minutes'),
    minLeadHours: whole(0, 168, 'hours'),
    maxAdvanceDays: whole(1, 365, 'days'),
    refundCutoffHours: whole(0, 720, 'hours'),
    allowCustomerEdits: z.boolean(),
    theatreChangeCutoffHours: whole(0, 720, 'hours'),
    kidsUnderAge: whole(1, 18, 'years'),
    kidsPerGuest: whole(1, 20, 'kids'),
  }),
  contact: z.object({
    whatsappNumber: z.string().trim().regex(/^\d{10,15}$/, 'Digits only with country code, e.g. 919876543210'),
    /** the first is the main number; same limits as the backend */
    phones: z.array(z.object({
      label: z.string().trim().max(30, 'At most 30 characters'),
      number: z.string().trim().min(5, 'Enter the number, e.g. +91 98765 43210').max(30, 'At most 30 characters'),
    })).min(1, 'Add at least one phone number').max(MAX_PHONES, `At most ${MAX_PHONES} phone numbers`),
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    address: z.string().trim().min(5, 'Too short').max(300),
    openingHours: z.string().trim().max(100),
    instagramUrl: optionalUrl,
    facebookUrl: optionalUrl,
    youtubeUrl: optionalUrl,
  }),
  reviews: z.object({
    googleRating: z.number({ error: 'Enter the rating' }).min(0, 'At least 0').max(5, 'At most 5')
      .refine((n) => Math.abs(n * 10 - Math.round(n * 10)) < 1e-9, 'One decimal place, e.g. 4.9'),
    googleReviewCount: whole(0, 10_000_000, 'the count'),
    googleReviewsUrl: optionalUrl,
  }),
  loyalty: z.object({
    enabled: z.boolean(),
    minCompletedBookings: whole(1, 100, 'the number of bookings'),
    rewardType: z.enum(['discount', 'points', 'both']),
    bonusPoints: whole(0, 100_000, 'the bonus points'),
    discountType: z.enum(['percent', 'flat']),
    /** percent, or rupees for a flat discount */
    discountValue: z.number({ error: 'Enter the discount' }).positive('More than 0').max(100_000),
    /** rupees; empty = no cap */
    maxDiscount: z.number().positive('More than 0').max(100_000).optional(),
    label: z.string().trim().min(2, 'At least 2 characters').max(40),
    stackWithCoupons: z.boolean(),
  }).superRefine((l, ctx) => {
    if (l.discountType === 'percent' && (!Number.isInteger(l.discountValue) || l.discountValue > 50)) {
      ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'A whole percent, at most 50' })
    }
  }),
  rewards: z.object({
    enabled: z.boolean(),
    /** rupees on screen (paise in the API) */
    pointValue: z.number({ error: 'Enter the value' }).min(0.01, 'At least ₹0.01').max(1000, 'At most ₹1,000')
      .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9, 'At most 2 decimal places'),
    pointsPerBooking: whole(0, 100_000, 'the points'),
    referrerPoints: whole(0, 100_000, 'the points'),
    friendPoints: whole(0, 100_000, 'the points'),
    maxRedeemPercent: whole(1, 90, 'the share'),
    minRedeemPoints: whole(0, 100_000, 'the points'),
    monthlyReferralCap: whole(1, 1000, 'the limit'),
  }),
})

export type SettingsFormValues = z.infer<typeof settingsFormSchema>

/** The phone list as editable rows; a backend from before the list sends one `phone` instead. */
function contactPhones(contact: Settings['contact'] & { phone?: string }) {
  if (contact.phones?.length) return contact.phones.map((p) => ({ label: p.label, number: p.number }))
  return [{ label: '', number: contact.phone ?? '' }]
}

export function settingsToForm(s: Settings): SettingsFormValues {
  const { decorationPricePaise, ...pricing } = s.pricing
  return {
    pricing: { ...pricing, decorationPrice: Number(paiseToRupees(decorationPricePaise)) },
    booking: { ...s.booking },
    contact: { ...s.contact, phones: contactPhones(s.contact) },
    reviews: { ...s.reviews },
    loyalty: {
      ...s.loyalty,
      discountValue: s.loyalty.discountType === 'flat' ? Number(paiseToRupees(s.loyalty.discountValue)) : s.loyalty.discountValue,
      maxDiscount: s.loyalty.maxDiscountPaise ? Number(paiseToRupees(s.loyalty.maxDiscountPaise)) : undefined,
    },
    rewards: (() => {
      const { pointValuePaise, ...r } = s.rewards
      return { ...r, pointValue: Number(paiseToRupees(pointValuePaise)) }
    })(),
  }
}

function formToSettings(v: SettingsFormValues): Pick<Settings, (typeof SETTINGS_SECTIONS)[number]> {
  const { decorationPrice, ...pricing } = v.pricing
  return {
    pricing: { ...pricing, decorationPricePaise: rupeesToPaise(decorationPrice) ?? 0 },
    booking: v.booking,
    contact: { ...v.contact, email: v.contact.email.trim().toLowerCase() },
    reviews: v.reviews,
    loyalty: (() => {
      const { maxDiscount, ...l } = v.loyalty
      return {
        ...l,
        label: l.label.trim(),
        discountValue: l.discountType === 'flat' ? rupeesToPaise(l.discountValue) ?? 0 : l.discountValue,
        // a cap only limits a percent discount
        maxDiscountPaise: l.discountType === 'percent' && maxDiscount ? rupeesToPaise(maxDiscount) ?? null : null,
      }
    })(),
    rewards: (() => {
      const { pointValue, ...r } = v.rewards
      return { ...r, pointValuePaise: rupeesToPaise(pointValue) ?? 100 }
    })(),
  }
}

/** Only what changed in the given sections, as a PATCH body plus a readable list of changes. */
function diffSections<S extends SettingsSection>(current: Settings, next: Pick<Settings, S>, sections: readonly S[]): { patch: SettingsPatch; changes: SettingChange[] } {
  const patch: Record<string, Record<string, unknown>> = {}
  const changes: SettingChange[] = []
  for (const section of sections) {
    for (const [field, to] of Object.entries(next[section])) {
      const from = (current[section] as Record<string, unknown>)[field]
      // by value: lists (phone numbers) are new arrays after every form edit
      if (JSON.stringify(from) === JSON.stringify(to)) continue
      patch[section] = { ...patch[section], [field]: to }
      changes.push({ path: `${section}.${field}`, from, to })
    }
  }
  return { patch: patch as SettingsPatch, changes }
}

/** Main Settings tab: only what changed. */
export function diffSettings(current: Settings, values: SettingsFormValues) {
  return diffSections(current, formToSettings(values), SETTINGS_SECTIONS)
}

// ---------------------------------------------------------------- Website tab

/** Marketing tags, homepage SEO and the offer strip. Limits mirror the backend. */
export const websiteFormSchema = z.object({
  tracking: z.object({
    gtmId: tagId(/^GTM-[A-Z0-9]{4,12}$/, 'GTM-XXXXXXX'),
    ga4Id: tagId(/^G-[A-Z0-9]{4,15}$/, 'G-XXXXXXXXXX'),
    metaPixelId: tagId(/^\d{6,20}$/, 'digits only'),
    googleAdsId: tagId(/^AW-\d{5,15}$/, 'AW-123456789'),
    googleAdsLabel: tagId(/^[\w-]{4,60}$/, 'the conversion label from Google Ads'),
  }).refine((t) => !t.googleAdsLabel || t.googleAdsId, { path: ['googleAdsId'], message: 'Enter the conversion ID for this label' }),
  seo: z.object({
    homeTitle: z.string().trim().min(10, 'At least 10 characters').max(SEO_TITLE_MAX, `At most ${SEO_TITLE_MAX} characters`),
    homeDescription: z.string().trim().min(50, 'At least 50 characters').max(SEO_DESCRIPTION_MAX, `At most ${SEO_DESCRIPTION_MAX} characters`),
    ogImageUrl: optionalUrl,
  }),
  promo: z.object({
    enabled: z.boolean(),
    text: z.string().trim().max(120, 'At most 120 characters'),
    couponCode: z.string().trim().toUpperCase().refine((v) => v === '' || /^[A-Z0-9_-]{2,30}$/.test(v), 'Letters, digits, - and _'),
    link: z.string().trim().max(300).refine((v) => v === '' || /^\/(?!\/)/.test(v) || /^https:\/\//i.test(v), 'A site path like /offers or an https:// link'),
    pages: z.enum(['all', 'home_booking']),
  }).refine((p) => !p.enabled || p.text.length > 0, { path: ['text'], message: 'Enter the offer text to show the strip' }),
  consent: z.object({
    analytics: z.boolean(),
    marketing: z.boolean(),
    bannerText: z.string().trim().min(20, 'At least 20 characters').max(300, 'At most 300 characters'),
    policyUrl: z.string().trim().max(300).refine((v) => v === '' || /^\/(?!\/)/.test(v) || /^https:\/\//i.test(v), 'A site path like /privacy or an https:// link'),
    version: z.number({ error: 'Enter a number' }).int('Whole number').min(1).max(1000),
  }),
})

export type WebsiteFormValues = z.infer<typeof websiteFormSchema>

export const websiteToForm = (s: Settings): WebsiteFormValues => ({ tracking: { ...s.tracking }, seo: { ...s.seo }, promo: { ...s.promo }, consent: { ...s.consent } })

/** Website tab: only what changed (values as the form resolver returns them: trimmed, coupon upper-cased). */
export function diffWebsite(current: Settings, values: WebsiteFormValues) {
  return diffSections(current, values, WEBSITE_SECTIONS)
}

// ---------------------------------------------------------------- Invoice tab

/** Sections on the Invoice tab. */
export const INVOICE_SECTIONS = ['invoice'] as const satisfies SettingsSection[]

/** Event confirmation & invoice texts. Limits mirror the backend. */
export const invoiceFormSchema = z.object({
  invoice: z.object({
    numberPrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{1,10}$/, 'Up to 10 letters, digits or -'),
    title: z.string().trim().min(3, 'At least 3 characters').max(60, 'At most 60 characters'),
    brandName: z.string().trim().min(2, 'At least 2 characters').max(40, 'At most 40 characters'),
    tagline: z.string().trim().max(60, 'At most 60 characters'),
    highlights: z.string().trim().max(120, 'At most 120 characters'),
    intro: z.string().trim().max(500, 'At most 500 characters'),
    notes: z.string().trim().max(1500, 'At most 1500 characters'),
    balanceNote: z.string().trim().max(60, 'At most 60 characters'),
    website: z.string().trim().max(100, 'At most 100 characters'),
    gstin: z.string().trim().toUpperCase().refine((v) => v === '' || /^\d{2}[A-Z0-9]{13}$/.test(v), 'A 15-character GSTIN, or leave empty'),
    signOff: z.string().trim().max(60, 'At most 60 characters'),
  }),
})

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>

export const invoiceToForm = (s: Settings): InvoiceFormValues => ({ invoice: { ...s.invoice } })

/** Invoice tab: only what changed. */
export function diffInvoice(current: Settings, values: InvoiceFormValues) {
  return diffSections(current, values, INVOICE_SECTIONS)
}
