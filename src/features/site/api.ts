import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import type { LoyaltyProgram, RewardsProgram } from '@/features/rewards/api'
import { getLastTouch, type Touch } from '@/features/tracking/attribution'
import { DEFAULT_KIDS_RULE, type KidsRule } from '@/lib/guestCount'

/** Business settings the website shows or calculates with (bob-admin GET /public/config, edited in Admin → Settings). */
export interface SiteConfig {
  pricing: {
    gstPercent: number
    pricesIncludeGst: boolean
    advancePercent: number
    allowFullPayment: boolean
    decorationPricePaise: number
  }
  booking: {
    slotHoldMinutes: number
    minLeadHours: number
    maxAdvanceDays: number
    refundCutoffHours: number
    /** kids rule (Admin → Settings → Booking rules; src/lib/guestCount.ts) */
    kidsUnderAge?: number
    kidsPerGuest?: number
  }
  contact: {
    /** digits with country code, e.g. 919876543210 */
    whatsappNumber: string
    /** numbers to call (Admin → Settings → Contact); the first is the main one */
    phones?: Array<{ label: string; number: string }>
    /** the main number (also sent for pages built before the list) */
    phone: string
    email: string
    address: string
    openingHours?: string
    /** full profile links; '' = none */
    instagramUrl?: string
    facebookUrl?: string
    youtubeUrl?: string
  }
  /** marketing tag IDs ('' = off), loaded after cookie consent (Admin → Settings → Website) */
  tracking?: TrackingIds
  /** homepage title / description, default share image */
  seo?: { homeTitle: string; homeDescription: string; ogImageUrl: string }
  /** titles and descriptions staff gave the fixed pages, by path (Admin → Website content → SEO) */
  pageSeo?: Record<string, { title?: string; description?: string }>
  /** overall Google rating: live from Google when connected (Settings → Website → Google reviews), else Settings → Reviews */
  reviews?: { googleRating: number; googleReviewCount: number; googleReviewsUrl?: string; writeReviewUrl?: string; source?: 'google' | 'manual' }
  /** cookie banner: groups offered, text, policy link, version */
  consent?: { analytics: boolean; marketing: boolean; bannerText: string; policyUrl: string; version: number }
  /** the offer strip across the top, or null when it is off */
  promo?: PromoStrip | null
  /** numbers shown to visitors of a campaign instead of the usual one (Admin → Campaigns → Phone numbers) */
  campaignNumbers?: CampaignNumber[]
  /** BOB Points rules (Admin → Settings → BOB Points) */
  rewards?: RewardsProgram
  /** regular customers (Admin → Settings → Regular customers) */
  loyalty?: LoyaltyProgram
}

export interface TrackingIds {
  gtmId: string
  ga4Id: string
  metaPixelId: string
  googleAdsId: string
  googleAdsLabel: string
}

export interface PromoStrip {
  text: string
  couponCode: string
  /** a site path (/offers) or an https link; '' = no link */
  link: string
  pages: 'all' | 'home_booking'
}

/** Blank source / medium / campaign matches any visitor. */
export interface CampaignNumber {
  phone: string
  /** digits with country code, or '' to keep the usual WhatsApp number */
  whatsappNumber: string
  source: string
  medium: string
  campaign: string
}

/** The first campaign number whose filled-in values all equal the visitor's latest source. */
export function matchCampaignNumber(numbers: CampaignNumber[] | undefined, touch: Touch | null): CampaignNumber | null {
  if (!numbers?.length || !touch) return null
  const same = (rule: string, value?: string) => !rule || rule === (value ?? '').trim().toLowerCase()
  return numbers.find((n) => (n.source || n.medium || n.campaign) && same(n.source, touch.source) && same(n.medium, touch.medium) && same(n.campaign, touch.campaign)) ?? null
}

function useCampaignNumber(): CampaignNumber | null {
  const { data } = useSiteConfig()
  return matchCampaignNumber(data?.campaignNumbers, getLastTouch())
}

export const siteKeys = { config: ['site', 'config'] as const }

export function useSiteConfig() {
  return useQuery({
    queryKey: siteKeys.config,
    queryFn: () => api.get<SiteConfig>('/config'),
    staleTime: 10 * 60_000,
  })
}

/** WhatsApp number from the campaign or Admin → Settings; empty until settings load. */
export function useWhatsappNumber(): string {
  const { data } = useSiteConfig()
  const campaign = useCampaignNumber()
  return campaign?.whatsappNumber || data?.contact.whatsappNumber || ''
}

const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

/** A number to call: `href` is the tel: link, `display` what to show, `label` what it is for ('' = none). */
export interface CallNumber {
  label: string
  href: string
  display: string
}

/**
 * Every number to call, main one first: for visitors of a campaign that has a number, only that
 * number; else the numbers from Admin → Settings → Contact; else the WhatsApp number.
 */
export function useCallNumbers(): CallNumber[] {
  const { data } = useSiteConfig()
  const whatsappNumber = useWhatsappNumber()
  const campaign = useCampaignNumber()
  if (campaign?.phone) return [{ label: '', href: telLink(campaign.phone), display: campaign.phone }]
  // phones: the list; phone alone: a backend from before the list
  const saved = data?.contact.phones ?? (data?.contact.phone ? [{ label: '', number: data.contact.phone }] : [])
  const phones = saved.filter((p) => p.number.trim())
  if (phones.length) return phones.map((p) => ({ label: p.label, href: telLink(p.number), display: p.number }))
  if (!whatsappNumber) return []
  return [{ label: '', href: `tel:+${whatsappNumber}`, display: `+91 ${whatsappNumber.slice(2)}` }]
}

/** The main number to call (the first of useCallNumbers), for Call buttons. */
export function useCallNumber(): CallNumber {
  return useCallNumbers()[0] ?? { label: '', href: 'tel:', display: '' }
}

/** Contact details from Admin → Settings → Contact. */
export function useContact() {
  const { data } = useSiteConfig()
  const c = data?.contact
  const campaign = useCampaignNumber()
  return {
    whatsappNumber: campaign?.whatsappNumber || c?.whatsappNumber || '',
    email: c?.email ?? '',
    address: c?.address ?? '',
    openingHours: c?.openingHours ?? '',
    instagramUrl: c?.instagramUrl ?? '',
    facebookUrl: c?.facebookUrl ?? '',
    youtubeUrl: c?.youtubeUrl ?? '',
  }
}

/** How kids count (Admin → Settings → Booking rules), or the default until the settings arrive. */
export function useKidsRule(): KidsRule {
  const { data } = useSiteConfig()
  return {
    underAge: data?.booking.kidsUnderAge ?? DEFAULT_KIDS_RULE.underAge,
    perGuest: data?.booking.kidsPerGuest ?? DEFAULT_KIDS_RULE.perGuest,
  }
}
