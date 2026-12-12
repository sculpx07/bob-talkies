import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { NotificationList, NotificationListParams, NotificationPreference, StaffEvent, StaffNotification, WhatsappPreference } from './types'

/*
 * The signed-in staff member's notifications (bob-admin /staff-notifications).
 *
 * New notifications are found by polling the unread count (cheap). When push arrives
 * (Firebase), its message handler only has to call refreshNotifications(): every list and
 * count below then refetches.
 */

const BASE = '/staff-notifications'

/** How often the bell checks for new notifications while the tab is open. */
export const UNREAD_POLL_MS = 30_000

export const notificationKeys = {
  all: ['staff-notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params: NotificationListParams) => [...notificationKeys.lists(), params] as const,
  unread: () => [...notificationKeys.all, 'unread'] as const,
  preferences: () => [...notificationKeys.all, 'preferences'] as const,
}

/** Refetches every notification list and the unread count (after a push message, for example). */
export const refreshNotifications = (qc: QueryClient) =>
  qc.invalidateQueries({ queryKey: notificationKeys.all, predicate: (q) => q.queryKey[1] !== 'preferences' })

// ---------------------------------------------------------------- reading

export function useNotifications(params: NotificationListParams, { enabled = true } = {}) {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => api.get<NotificationList>(BASE, { ...params, unread: params.unread || undefined }),
    enabled,
    staleTime: 0,
    placeholderData: (previous) => previous,
  })
}

/** The bell's number. Polls while the tab is visible; refetches when the tab is focused again. */
export function useUnreadCount() {
  const qc = useQueryClient()
  return useQuery({
    queryKey: notificationKeys.unread(),
    queryFn: async () => {
      const { unread } = await api.get<{ unread: number }>(`${BASE}/unread-count`)
      // the count moved: open lists are out of date
      const before = qc.getQueryData<number>(notificationKeys.unread())
      if (before !== undefined && before !== unread) qc.invalidateQueries({ queryKey: notificationKeys.lists() })
      return unread
    },
    refetchInterval: UNREAD_POLL_MS,
    refetchIntervalInBackground: false,
    staleTime: 10_000,
  })
}

// ---------------------------------------------------------------- changing

/** Updates a notification in every cached list straight away, so the UI does not wait. */
function patchCached(qc: QueryClient, id: string, change: (n: StaffNotification) => StaffNotification | null) {
  qc.setQueriesData<NotificationList>({ queryKey: notificationKeys.lists() }, (data) => {
    if (!data) return data
    const notifications = data.notifications.flatMap((n) => {
      if (n.id !== id) return [n]
      const next = change(n)
      return next ? [next] : []
    })
    return { ...data, notifications }
  })
}

function useNotificationMutation<TVars>(fn: (vars: TVars) => Promise<unknown>, optimistic?: (qc: QueryClient, vars: TVars) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onMutate: (vars) => optimistic?.(qc, vars),
    onSettled: () => refreshNotifications(qc),
  })
}

export const useMarkRead = () =>
  useNotificationMutation(
    (id: string) => api.patch(`${BASE}/${id}/read`),
    (qc, id) => patchCached(qc, id, (n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })),
  )

export const useMarkUnread = () =>
  useNotificationMutation(
    (id: string) => api.patch(`${BASE}/${id}/unread`),
    (qc, id) => patchCached(qc, id, (n) => ({ ...n, readAt: null })),
  )

export const useMarkAllRead = () =>
  useNotificationMutation(() => api.patch<{ marked: number }>(`${BASE}/read-all`).then((r) => r.marked))

export const useDeleteNotification = () =>
  useNotificationMutation(
    (id: string) => api.delete(`${BASE}/${id}`),
    (qc, id) => patchCached(qc, id, () => null),
  )

export interface TestNotificationResult {
  notification: StaffNotification
  /** null when push is off on the server */
  push: { devices: number; sent: number; failed: number } | null
  /** null when WhatsApp did not run for it; otherwise sent / failed / skipped, with the reason */
  whatsapp: { status: 'sending' | 'sent' | 'failed' | 'skipped'; reason: string } | null
}

/**
 * An example notification to yourself only, through the real path: it lands in the bell and
 * goes to your push devices. `event` defaults to the first one your role sees.
 */
export function useSendTestNotification() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (event?: StaffEvent) => api.post<TestNotificationResult>(`${BASE}/test`, event ? { event } : {}),
    onSettled: () => refreshNotifications(qc),
  })
}

// ---------------------------------------------------------------- WhatsApp ("WhatsApp me")

const whatsappKey = [...notificationKeys.all, 'whatsapp'] as const

/** This person's WhatsApp switch and number, and which notifications reach them on WhatsApp. */
export function useWhatsappPreference() {
  return useQuery({ queryKey: whatsappKey, queryFn: () => api.get<WhatsappPreference>(`${BASE}/whatsapp`) })
}

export function useUpdateWhatsappPreference() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { enabled: boolean }) => api.put<WhatsappPreference>(`${BASE}/whatsapp`, body),
    onSuccess: (data) => qc.setQueryData(whatsappKey, data),
  })
}

// ---------------------------------------------------------------- preferences

/** The events this person may get (from their role), each switched on or off. */
export function useNotificationPreferences() {
  return useQuery({
    queryKey: notificationKeys.preferences(),
    queryFn: () => api.get<{ preferences: NotificationPreference[] }>(`${BASE}/preferences`).then((r) => r.preferences),
  })
}

export function useUpdateNotificationPreferences() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (muted: StaffEvent[]) =>
      api.put<{ preferences: NotificationPreference[] }>(`${BASE}/preferences`, { muted }).then((r) => r.preferences),
    onSuccess: (preferences) => qc.setQueryData(notificationKeys.preferences(), preferences),
  })
}
