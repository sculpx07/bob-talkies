import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type { AuditEntry, AuditListParams } from './types'

export const auditKeys = {
  all: ['audit'] as const,
  list: (params: AuditListParams) => [...auditKeys.all, params] as const,
}

/** Entries, newest first, plus the areas that have entries (for the filter). */
export function useAuditLog(params: AuditListParams) {
  return useQuery({
    queryKey: auditKeys.list(params),
    queryFn: ({ signal }) => api.get<Paginated<'entries', AuditEntry> & { areas: string[] }>('/audit-logs', { ...params }, signal),
    placeholderData: keepPreviousData,
  })
}
