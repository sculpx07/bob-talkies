import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type { ConsentRecord, MetaCapiSettings, SettingChange, SettingHistoryEntry, Settings, SettingsPatch } from './types'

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
