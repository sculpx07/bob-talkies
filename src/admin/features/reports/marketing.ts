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

export interface MarketingQuery {
  from: string
  to: string
  platform?: string
  /** campaign key; '' = no campaign name, undefined = all */
  campaign?: string
  theatre?: string
  occasion?: string
  owner?: string
}

export interface MarketingNumbers {
  leads: number
  bookings: number
  revenuePaise: number
  /** null when there is no spend, or it cannot be split by the chosen filters */
  spendPaise: number | null
  costPerLeadPaise: number | null
  costPerBookingPaise: number | null
  roas: number | null
}

export interface CampaignRow extends MarketingNumbers {
  platform: Platform
  campaignKey: string
  campaign: string
}

export interface MarketingReport {
  spendShown: boolean
  totals: MarketingNumbers
  rows: CampaignRow[]
  options: { campaigns: { value: string; label: string }[]; occasions: string[]; owners: string[] }
}

export interface MarketingDetails {
  leads: { id: string; name: string; mobile: string; status: string; owner: string; createdAt: string }[] | null
  bookings: { id: string; bookingNumber: string; name: string; date: string; theatreName: string; revenuePaise: number }[] | null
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
