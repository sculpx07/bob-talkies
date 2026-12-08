import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import { settingKeys } from '../api'
import type { StorageSettings, StorageSettingsPatch, StorageTestResult } from './types'

const storageKey = [...settingKeys.all, 'storage'] as const

/** Needs "Integrations": the S3 key is a secret. */
export function useStorageSettings() {
  return useQuery({
    queryKey: storageKey,
    queryFn: () => api.get<{ storage: StorageSettings }>('/storage-settings').then((r) => r.storage),
  })
}

export function useUpdateStorageSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: StorageSettingsPatch) => api.patch<{ storage: StorageSettings }>('/storage-settings', patch).then((r) => r.storage),
    onSuccess: (storage) => qc.setQueryData(storageKey, storage),
  })
}

/** Uploads, opens and deletes a small test file in the saved bucket. */
export function useTestStorage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<StorageTestResult>('/storage-settings/test'),
    onSettled: () => qc.invalidateQueries({ queryKey: storageKey }),
  })
}
