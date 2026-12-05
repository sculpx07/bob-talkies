import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import { settingKeys } from '../api'
import type { NotificationLogPage, NotificationLogParams, NotificationSettings, NotificationSettingsPatch, NotifyChannel } from './types'

export const notificationKeys = {
  settings: () => [...settingKeys.all, 'notifications'] as const,
  log: (params: NotificationLogParams) => [...settingKeys.all, 'notifications', 'log', params] as const,
}

export function useNotificationSettings() {
  return useQuery({
    queryKey: notificationKeys.settings(),
    queryFn: () => api.get<{ notifications: NotificationSettings }>('/notification-settings').then((r) => r.notifications),
  })
}

export function useUpdateNotificationSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: NotificationSettingsPatch) =>
      api.patch<{ notifications: NotificationSettings }>('/notification-settings', patch).then((r) => r.notifications),
    onSuccess: (s) => qc.setQueryData(notificationKeys.settings(), s),
  })
}

/** Sends an example message on one channel with the saved settings. */
export function useSendTestNotification() {
  return useMutation({
    mutationFn: (body: { channel: NotifyChannel; to: string }) => api.post<{ ok: boolean; message: string }>('/notification-settings/test', body),
  })
}

/** Messages sent (or not) for bookings, newest first. */
export function useNotificationLog(params: NotificationLogParams, enabled = true) {
  return useQuery({
    queryKey: notificationKeys.log(params),
    queryFn: ({ signal }) => api.get<NotificationLogPage>('/notification-settings/log', { ...params }, signal),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    enabled,
  })
}

export function useRetryNotification() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post(`/notification-settings/log/${id}/retry`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...settingKeys.all, 'notifications', 'log'] }),
  })
}
