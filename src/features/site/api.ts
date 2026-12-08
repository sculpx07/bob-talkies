import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { config as env } from '@/lib/config'
import type { LoyaltyProgram, RewardsProgram } from '@/features/rewards/api'
import { getLastTouch, type Touch } from '@/features/tracking/attribution'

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
  }
  contact: {
    /** digits with country code, e.g. 919876543210 */
    whatsappNumber: string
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

/** WhatsApp number from Settings; the build-time number covers the moment before settings load. */
export function useWhatsappNumber(): string {
  const { data } = useSiteConfig()
  const campaign = useCampaignNumber()
  return campaign?.whatsappNumber || data?.contact.whatsappNumber || env.whatsappNumber
}

const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

/**
 * The number to call: the campaign's number for visitors of a campaign that has one, else the
 * phone number from Settings, else the WhatsApp number. `href` is the tel: link, `display` what to show.
 */
export function useCallNumber(): { href: string; display: string } {
  const { data } = useSiteConfig()
  const whatsappNumber = useWhatsappNumber()
  const campaign = useCampaignNumber()
  const phone = campaign?.phone || data?.contact.phone
  if (phone) return { href: telLink(phone), display: phone }
  return { href: `tel:+${whatsappNumber}`, display: `+91 ${whatsappNumber.slice(2)}` }
}

/** Contact details from Admin → Settings → Contact. */
export function useContact() {
  const { data } = useSiteConfig()
  const c = data?.contact
  const campaign = useCampaignNumber()
  return {
    whatsappNumber: campaign?.whatsappNumber || c?.whatsappNumber || env.whatsappNumber,
    phone: campaign?.phone || (c?.phone ?? ''),
    email: c?.email ?? '',
    address: c?.address ?? '',
    openingHours: c?.openingHours ?? '',
    instagramUrl: c?.instagramUrl ?? '',
    facebookUrl: c?.facebookUrl ?? '',
    youtubeUrl: c?.youtubeUrl ?? '',
  }
}
