import { z } from 'zod'
import { slugify } from '@/admin/lib/utils/slugify'
import type { CampaignNumber, CampaignNumberInput, LandingPage, LandingPageInput, LandingVariant, LinkKind, TrackingLink, TrackingLinkInput, VariantKey } from './types'
import { VARIANT_KEYS } from './types'

const optionalUrl = z.string().trim().max(600).refine((v) => !v || /^https?:\/\/\S+$/i.test(v), 'Must start with http:// or https://')

/** Landing page form. Limits mirror the backend (validators/campaign.validator.js). */
const variantSchema = z.object({
  key: z.enum(['A', 'B', 'C', 'D']),
  label: z.string().trim().max(80),
  weight: z.number({ error: 'Enter a share' }).int('Whole number').min(0, 'At least 0').max(100, 'At most 100'),
  isActive: z.boolean(),
  headline: z.string().trim().min(3, 'Headline is required').max(140),
  subheadline: z.string().trim().max(300),
  body: z.string().trim().max(2000),
  bullets: z.array(z.string().trim().max(120)).max(8, 'At most 8 points'),
  image: optionalUrl,
  videoUrl: optionalUrl,
  offerText: z.string().trim().max(200),
  couponCode: z.string().trim().toUpperCase().refine((v) => !v || /^[A-Z0-9]{3,20}$/.test(v), '3-20 letters or numbers'),
  ctaLabel: z.string().trim().min(1, 'Button text is required').max(40),
  ctaType: z.enum(['book', 'enquiry', 'whatsapp', 'call']),
})

export const landingFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Name is required').max(100),
    slug: z.string().trim().toLowerCase().max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and hyphens, e.g. diwali-offer'),
    occasion: z.string(),
    showEnquiryForm: z.boolean(),
    seoTitle: z.string().trim().max(120),
    seoDescription: z.string().trim().max(300),
    utmSource: z.string().trim().max(100),
    utmMedium: z.string().trim().max(100),
    utmCampaign: z.string().trim().max(150),
    utmContent: z.string().trim().max(150),
    variants: z.array(variantSchema).min(1, 'Add at least one version').max(4),
  })
  .superRefine((v, ctx) => {
    v.variants.forEach((variant, i) => {
      if (variant.ctaType === 'enquiry' && !v.showEnquiryForm) {
        ctx.addIssue({ code: 'custom', path: ['variants', i, 'ctaType'], message: 'Switch on the enquiry form for this button' })
      }
    })
  })

export type LandingFormValues = z.infer<typeof landingFormSchema>
export type VariantFormValues = LandingFormValues['variants'][number]

export const LANDING_FORM_FIELDS = Object.keys(landingFormSchema.shape)

/** API -> form field names. */
export const landingFieldMap = (f: string) =>
  ({ 'campaign.source': 'utmSource', 'campaign.medium': 'utmMedium', 'campaign.campaign': 'utmCampaign', 'campaign.content': 'utmContent' } as Record<string, string>)[f] ?? f

export function emptyVariant(key: VariantKey, copyFrom?: VariantFormValues): VariantFormValues {
  if (copyFrom) return { ...copyFrom, key, label: '', bullets: [...copyFrom.bullets] }
  return {
    key, label: '', weight: 50, isActive: true,
    headline: '', subheadline: '', body: '', bullets: [], image: '', videoUrl: '',
    offerText: '', couponCode: '', ctaLabel: 'Book now', ctaType: 'book',
  }
}

/** The next free version letter, or null when all four are used. */
export const nextVariantKey = (used: string[]): VariantKey | null => VARIANT_KEYS.find((k) => !used.includes(k)) ?? null

export function emptyLandingForm(): LandingFormValues {
  return {
    name: '', slug: '', occasion: '', showEnquiryForm: true, seoTitle: '', seoDescription: '',
    utmSource: '', utmMedium: '', utmCampaign: '', utmContent: '',
    variants: [emptyVariant('A')],
  }
}

export function landingToForm(p: LandingPage): LandingFormValues {
  return {
    name: p.name, slug: p.slug, occasion: p.occasion ?? '', showEnquiryForm: p.showEnquiryForm,
    seoTitle: p.seoTitle ?? '', seoDescription: p.seoDescription ?? '',
    utmSource: p.campaign?.source ?? '', utmMedium: p.campaign?.medium ?? '', utmCampaign: p.campaign?.campaign ?? '', utmContent: p.campaign?.content ?? '',
    variants: p.variants.map((v: LandingVariant) => ({ ...v, bullets: [...v.bullets] })),
  }
}

export function formToLandingInput(v: LandingFormValues): LandingPageInput {
  return {
    name: v.name, slug: v.slug, occasion: v.occasion, showEnquiryForm: v.showEnquiryForm,
    seoTitle: v.seoTitle, seoDescription: v.seoDescription,
    campaign: { source: v.utmSource, medium: v.utmMedium, campaign: v.utmCampaign, content: v.utmContent },
    variants: v.variants.map((variant) => ({ ...variant, bullets: variant.bullets.map((b) => b.trim()).filter(Boolean), couponCode: variant.couponCode.toUpperCase() })),
  }
}

/** "Diwali Offer 2026" -> "diwali-offer-2026" (suggested address while the name is typed). */
export const suggestSlug = (name: string) => slugify(name).slice(0, 60)

/**
 * The link to share for a page, with its UTM values.
 * Lowercase and no spaces, so the same campaign is never counted under two spellings.
 */
export function campaignLink(origin: string, slug: string, utm: { source?: string; medium?: string; campaign?: string; content?: string }): string {
  const clean = (value?: string) => (value ?? '').trim().toLowerCase().replace(/\s+/g, '_')
  const params = new URLSearchParams()
  if (clean(utm.source)) params.set('utm_source', clean(utm.source))
  if (clean(utm.medium)) params.set('utm_medium', clean(utm.medium))
  if (clean(utm.campaign)) params.set('utm_campaign', clean(utm.campaign))
  if (clean(utm.content)) params.set('utm_content', clean(utm.content))
  const query = params.toString()
  return `${origin}/lp/${slug}${query ? `?${query}` : ''}`
}

// ---------------------------------------------------------------- campaign phone numbers

export const numberFormSchema = z
  .object({
    label: z.string().trim().min(2, 'Label is required').max(80),
    phone: z.string().trim().regex(/^\+?[\d\s-]{8,20}$/, 'Enter a phone number, e.g. +91 98765 43210'),
    whatsappNumber: z.string().trim().refine((v) => !v || /^\d{10,15}$/.test(v), 'Digits only with country code, e.g. 919876543210'),
    source: z.string().trim().max(100),
    medium: z.string().trim().max(100),
    campaign: z.string().trim().max(150),
    isActive: z.boolean(),
    sortOrder: z.number({ error: 'Enter a number' }).int().min(0).max(10000),
  })
  .refine((v) => Boolean(v.source || v.medium || v.campaign), { path: ['source'], message: 'Fill in a source, medium or campaign' })

export type NumberFormValues = z.infer<typeof numberFormSchema>
export const NUMBER_FORM_FIELDS = ['label', 'phone', 'whatsappNumber', 'source', 'medium', 'campaign', 'isActive', 'sortOrder']

export const numberToForm = (n?: CampaignNumber): NumberFormValues => ({
  label: n?.label ?? '', phone: n?.phone ?? '', whatsappNumber: n?.whatsappNumber ?? '',
  source: n?.source ?? '', medium: n?.medium ?? '', campaign: n?.campaign ?? '',
  isActive: n?.isActive ?? true, sortOrder: n?.sortOrder ?? 0,
})

export const formToNumberInput = (v: NumberFormValues): CampaignNumberInput => ({
  ...v,
  source: v.source.toLowerCase(), medium: v.medium.toLowerCase(), campaign: v.campaign.toLowerCase(),
})

// ---------------------------------------------------------------- tracking links and QR codes

/** "Foodie Hyd" -> "foodie_hyd", the form UTM values take (docs/tracking/utm-naming-guide.md). */
export const suggestUtmValue = (text: string) => slugify(text).replace(/-/g, '_').slice(0, 100)

const utmValue = (max: number) =>
  z.string().trim().toLowerCase().min(1, 'Required').max(max).regex(/^[a-z0-9_\s-]+$/, 'Letters, numbers and underscores only')

export const linkFormSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  kind: z.enum(['influencer', 'location', 'poster', 'partner', 'other']),
  destination: z.string().trim().toLowerCase().max(200).regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/, 'Start with /, e.g. /offers or /lp/diwali-offer'),
  source: utmValue(100),
  medium: utmValue(100),
  campaign: utmValue(150),
  content: utmValue(150),
})

export type LinkFormValues = z.infer<typeof linkFormSchema>
export const LINK_FORM_FIELDS = Object.keys(linkFormSchema.shape)

/** API -> form field names. */
export const linkFieldMap = (f: string) => f.replace(/^utm\./, '')

/** Source and medium a new link starts with (the values of the naming guide). */
export const LINK_KIND_DEFAULTS: Record<LinkKind, { source: string; medium: string }> = {
  influencer: { source: 'instagram', medium: 'influencer' },
  location: { source: 'offline', medium: 'qr' },
  poster: { source: 'offline', medium: 'qr' },
  partner: { source: '', medium: 'affiliate' },
  other: { source: '', medium: '' },
}

export const linkToForm = (l?: TrackingLink): LinkFormValues => ({
  name: l?.name ?? '', kind: l?.kind ?? 'influencer', destination: l?.destination ?? '/',
  source: l?.utm.source ?? LINK_KIND_DEFAULTS.influencer.source, medium: l?.utm.medium ?? LINK_KIND_DEFAULTS.influencer.medium,
  campaign: l?.utm.campaign ?? '', content: l?.utm.content ?? '',
})

export const formToLinkInput = ({ name, kind, destination, ...utm }: LinkFormValues): TrackingLinkInput => ({ name, kind, destination, utm })
