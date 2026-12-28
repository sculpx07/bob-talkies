import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Audience, AudiencePreview, Broadcast, BroadcastChannel, BroadcastList, BroadcastOptions, NewBroadcast, RecipientList } from './types'

const KEY = ['broadcasts'] as const
const REFRESH_MS = 5000
const isActive = (b: Broadcast) => b.status !== 'done' && b.status !== 'cancelled'

export function useBroadcasts(page: number) {
  return useQuery({
    queryKey: [...KEY, 'list', page],
    queryFn: ({ signal }) => api.get<BroadcastList>('/broadcasts', { page, limit: 20 }, signal),
    placeholderData: keepPreviousData,
    // progress shows by itself while something is being sent
    refetchInterval: (q) => (q.state.data?.broadcasts.some(isActive) ? REFRESH_MS : false),
  })
}

export function useBroadcast(id: string) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: ({ signal }) => api.get<{ broadcast: Broadcast }>(`/broadcasts/${id}`, undefined, signal).then((r) => r.broadcast),
    // delivery reports keep arriving after the last message was sent
    refetchInterval: (q) => (q.state.data && isActive(q.state.data) ? REFRESH_MS : REFRESH_MS * 6),
  })
}

/** `counts`: the broadcast's own numbers. The list is read again as soon as one of them changes. */
export function useRecipients(id: string, params: { page: number; status?: string }, counts?: Broadcast['counts']) {
  return useQuery({
    queryKey: [...KEY, id, 'recipients', params, counts],
    queryFn: ({ signal }) => api.get<RecipientList>(`/broadcasts/${id}/recipients`, { ...params, limit: 25 }, signal),
    placeholderData: keepPreviousData,
  })
}

export function useBroadcastOptions(enabled: boolean) {
  return useQuery({ queryKey: [...KEY, 'options'], queryFn: ({ signal }) => api.get<BroadcastOptions>('/broadcasts/options', undefined, signal), enabled })
}

export function useAudiencePreview(channel: BroadcastChannel, audience: Audience, enabled: boolean) {
  return useQuery({
    queryKey: [...KEY, 'preview', channel, audience],
    queryFn: () => api.post<AudiencePreview>('/broadcasts/preview', { channel, audience }),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useCreateBroadcast() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: NewBroadcast) => api.post<{ broadcast: Broadcast }>('/broadcasts', body).then((r) => r.broadcast),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useBroadcastAction(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (action: 'cancel' | 'retry') => api.post<{ broadcast: Broadcast }>(`/broadcasts/${id}/${action}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
