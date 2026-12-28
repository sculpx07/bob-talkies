import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type { ConsentRecord, GoogleAdsFeed, GoogleReviewsSettings, MetaCapiSettings, SettingChange, SettingHistoryEntry, Settings, SettingsPatch } from './types'

export const settingKeys = {
  all: ['settings'] as const,
  current: () => [...settingKeys.all, 'current'] as const,
  history: (page: number) => [...settingKeys.all, 'history', page] as const,
}

export function useSettings() {
  return useQuery({
    queryKey: settingKeys.current(),
    queryFn: () => api.get<{ settings: Settings }>('/settings').then((r) => r.settings),
  })
}

export function useSettingHistory(page: number) {
  return useQuery({
    queryKey: settingKeys.history(page),
    queryFn: () => api.get<Paginated<'history', SettingHistoryEntry>>('/settings/history', { page, limit: 20 }),
    placeholderData: keepPreviousData,
  })
}

/** Needs "Edit settings". Sends only the changed fields. */
export function useUpdateSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: SettingsPatch) => api.patch<{ settings: Settings; changes: SettingChange[] }>('/settings', patch),
    onSuccess: ({ settings }) => {
      qc.setQueryData(settingKeys.current(), settings)
      qc.invalidateQueries({ queryKey: [...settingKeys.all, 'history'] })
    },
  })
}

// ---------------------------------------------------------------- Website tab extras

export type ConsentLog = Paginated<'records', ConsentRecord> & { last30Days: Record<ConsentRecord['action'], number> }

/** Cookie choices made on the website, newest first. */
export function useConsentLog(page: number) {
  return useQuery({
    queryKey: [...settingKeys.all, 'consent-log', page],
    queryFn: () => api.get<ConsentLog>('/settings/consent-log', { page, limit: 10 }),
    placeholderData: keepPreviousData,
  })
}

const googleReviewsKey = [...settingKeys.all, 'google-reviews'] as const

/** Needs "Integrations". */
export function useGoogleReviewsSettings(enabled = true) {
  return useQuery({
    queryKey: googleReviewsKey,
    queryFn: () => api.get<{ googleReviews: GoogleReviewsSettings }>('/settings/google-reviews').then((r) => r.googleReviews),
    enabled,
  })
}

export function useUpdateGoogleReviews() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { enabled?: boolean; placeId?: string; apiKey?: string; minRating?: number }) =>
      api.patch<{ googleReviews: GoogleReviewsSettings }>('/settings/google-reviews', body).then((r) => r.googleReviews),
    onSuccess: (data) => qc.setQueryData(googleReviewsKey, data),
  })
}

/** Fetches from Google now and reports what came back. */
export function useTestGoogleReviews() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<{ ok: boolean; message: string; googleReviews: GoogleReviewsSettings }>('/settings/google-reviews/test'),
    onSuccess: (r) => qc.setQueryData(googleReviewsKey, r.googleReviews),
  })
}

const googleAdsFeedKey = [...settingKeys.all, 'google-ads-feed'] as const

/** Needs "Integrations". */
export function useGoogleAdsFeed(enabled = true) {
  return useQuery({
    queryKey: googleAdsFeedKey,
    queryFn: () => api.get<{ feed: GoogleAdsFeed }>('/settings/google-ads-feed').then((r) => r.feed),
    enabled,
  })
}

export function useUpdateGoogleAdsFeed() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<Pick<GoogleAdsFeed, 'enabled' | 'bookingConversion' | 'leadConversion'>>) =>
      api.patch<{ feed: GoogleAdsFeed }>('/settings/google-ads-feed', body).then((r) => r.feed),
    onSuccess: (feed) => qc.setQueryData(googleAdsFeedKey, feed),
  })
}

export function useNewGoogleAdsFeedPassword() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<{ password: string; feed: GoogleAdsFeed }>('/settings/google-ads-feed/password'),
    onSuccess: (r) => qc.setQueryData(googleAdsFeedKey, r.feed),
  })
}

const metaCapiKey = [...settingKeys.all, 'meta-capi'] as const

/** Needs "Integrations". */
export function useMetaCapi(enabled = true) {
  return useQuery({
    queryKey: metaCapiKey,
    queryFn: () => api.get<{ metaCapi: MetaCapiSettings }>('/settings/meta-capi').then((r) => r.metaCapi),
    enabled,
  })
}

export function useUpdateMetaCapi() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { enabled?: boolean; accessToken?: string; testEventCode?: string }) =>
      api.patch<{ metaCapi: MetaCapiSettings }>('/settings/meta-capi', body).then((r) => r.metaCapi),
    onSuccess: (data) => qc.setQueryData(metaCapiKey, data),
  })
}

export function useTestMetaCapi() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<{ ok: boolean; message: string }>('/settings/meta-capi/test'),
    onSettled: () => qc.invalidateQueries({ queryKey: metaCapiKey }),
  })
}
