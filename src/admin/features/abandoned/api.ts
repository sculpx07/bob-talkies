import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { AbandonedFilters, AbandonedList } from './types'

export function useAbandonedBookings(params: AbandonedFilters & { page: number; limit: number }) {
  return useQuery({
    queryKey: ['abandoned-bookings', params],
    queryFn: ({ signal }) => api.get<AbandonedList>('/abandoned-bookings', { ...params }, signal),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000, // forms arrive on their own
  })
}

/** Every record matching the filters, as a spreadsheet. */
export const downloadAbandonedCsv = (filters: AbandonedFilters) => api.download('/abandoned-bookings/export.csv', { ...filters })
