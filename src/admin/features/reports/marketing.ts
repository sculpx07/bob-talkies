import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import { saveBlob } from '@/admin/lib/utils/download'
import { reportKeys } from './api'

/* Reports → Marketing: /reports/marketing (bob-admin services/marketing). */

export type Platform = 'google' | 'meta' | 'other' | 'organic' | 'unattributed'
export type SpendPlatform = 'google' | 'meta' | 'other'

export const PLATFORM_LABELS: Record<Platform, string> = {
  google: 'Google Ads',
  meta: 'Meta Ads',
  other: 'Other campaigns',
  organic: 'Organic / direct',
  unattributed: 'No source recorded',
}

/** Kinds of campaign (bob-admin constants/marketing.js CAMPAIGN_TYPES). */
export const CAMPAIGN_TYPE_LABELS: Record<string, string> = {
  generic_search: 'Generic Search',
  brand_search: 'Brand Search',
  pmax: 'Performance Max',
  demand_gen: 'Demand Gen',
  meta: 'Meta ads',
  influencer: 'Influencer',
  qr: 'QR code',
  whatsapp: 'WhatsApp',
  email: 'Email',
  affiliate: 'Affiliate',
  other: 'Other campaign',
  none: 'No campaign',
}

export interface MarketingQuery {
  from: string
  to: string
  platform?: string
  /** a key of CAMPAIGN_TYPE_LABELS */
  type?: string
  /** campaign key; '' = no campaign name, undefined = all */
  campaign?: string
  theatre?: string
  occasion?: string
  owner?: string
}

/** null = nothing to divide by, or it cannot be split by the chosen filters */
export interface MarketingNumbers {
  leads: number
  formEnquiries: number
  qualifiedLeads: number
  bookings: number
  /** made on the website; the rest were added by staff */
  onlineBookings: number
  cancelled: number
  completed: number
  revenuePaise: number
  onlineRevenuePaise: number
  refundedPaise: number
  addonRevenuePaise: number
  addonAttachRate: number | null
  averageBookingPaise: number | null
  // website visits
  sessions: number | null
  callClicks: number | null
  whatsappClicks: number | null
  bookingStarts: number | null
  slotSelections: number | null
  paymentAttempts: number | null
  conversionRate: number | null
  // phone calls, reported by Sculpx CRM
  calls: number | null
  answeredCalls: number | null
  missedCalls: number | null
  /** missed, but we talked to them afterwards */
  missedReached: number | null
  genuineCalls: number | null
  invalidCalls: number | null
  callsUnder30s: number | null
  callsUnder2m: number | null
  callsUnder5m: number | null
  calls5mOrMore: number | null
  // the ad platforms' own figures
  spendPaise: number | null
  impressions: number | null
  reach: number | null
  clicks: number | null
  ctr: number | null
  costPerClickPaise: number | null
  costPerLeadPaise: number | null
  costPerQualifiedPaise: number | null
  costPerBookingPaise: number | null
  roas: number | null
}

export interface AddonRow {
  occasion: string
  bookings: number
  attachRate: number | null
  revenuePaise: number
  views: number | null
  picks: number | null
}

export interface CampaignRow extends MarketingNumbers {
  platform: Platform
  campaignKey: string
  campaign: string
  type: string
}

export interface MarketingReport {
  generatedAt: string
  /** last day ad spend was uploaded for */
  spendUpTo: string | null
  spendShown: boolean
  totals: MarketingNumbers
  rows: CampaignRow[]
  addons: AddonRow[]
  options: { campaigns: { value: string; label: string }[]; occasions: string[]; owners: string[] }
}

export interface MarketingDetails {
  leads: { id: string; name: string; mobile: string; status: string; owner: string; createdAt: string }[] | null
  bookings: { id: string; bookingNumber: string; name: string; date: string; theatreName: string; online: boolean; revenuePaise: number }[] | null
  calls: { id: string; name: string; mobile: string; leadId: string; answered: boolean; durationSec: number; startedAt: string; reachedLater: boolean }[] | null
  callCount: number
  leadCount: number
  bookingCount: number
}

export interface SpendUploadResult { rows: number; campaigns: number; from: string; to: string; spendPaise: number }

// an empty campaign key means "no campaign name", which the query string helper would drop
const params = ({ campaign, ...rest }: MarketingQuery) => ({ ...rest, ...(campaign !== undefined && { campaign: campaign || '_' }) })

export function useMarketingReport(query: MarketingQuery, enabled = true) {
  return useQuery({
    queryKey: [...reportKeys.all, 'marketing', query],
    queryFn: ({ signal }) => api.get<MarketingReport>('/reports/marketing', params(query), signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useMarketingDetails(query: MarketingQuery | null) {
  return useQuery({
    queryKey: [...reportKeys.all, 'marketing-details', query],
    queryFn: ({ signal }) => api.get<MarketingDetails>('/reports/marketing/details', params(query!), signal),
    enabled: query !== null,
  })
}

export function useExportMarketing() {
  return useMutation({
    mutationFn: async ({ kind, ...query }: MarketingQuery & { kind: 'campaigns' | 'records' }) => {
      const blob = await api.download('/reports/marketing.csv', { ...params(query), kind })
      saveBlob(blob, `bob-marketing-${kind}-${query.from}-to-${query.to}.csv`)
    },
  })
}

export function useUploadSpend() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { platform: SpendPlatform; csv: string }) => api.post<SpendUploadResult>('/reports/marketing/spend', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: reportKeys.all }),
  })
}
