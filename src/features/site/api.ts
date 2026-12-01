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
  }
  /** numbers shown to visitors of a campaign instead of the usual one (Admin → Campaigns → Phone numbers) */
  campaignNumbers?: CampaignNumber[]
  /** BOB Points rules (Admin → Settings → BOB Points) */
  rewards?: RewardsProgram
  /** regular customers (Admin → Settings → Regular customers) */
  loyalty?: LoyaltyProgram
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

/**
 * The number to call: the campaign's number for visitors of a campaign that has one, else the
 * usual number. `href` is the tel: link, `display` what to show.
 */
export function useCallNumber(): { href: string; display: string } {
  const whatsappNumber = useWhatsappNumber()
  const campaign = useCampaignNumber()
  if (campaign?.phone) return { href: `tel:${campaign.phone.replace(/[^\d+]/g, '')}`, display: campaign.phone }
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
  }
}
