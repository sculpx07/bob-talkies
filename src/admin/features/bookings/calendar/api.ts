import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import { bookingKeys } from '../api'
import type { CalendarEntryDetail, CalendarEntryType, CalendarRange } from './types'

export const calendarKeys = {
  all: [...bookingKeys.all, 'calendar'] as const,
  range: (from: string, to: string, theatre: string) => [...calendarKeys.all, from, to, theatre] as const,
  entry: (type: CalendarEntryType, id: string) => [...calendarKeys.all, 'entry', type, id] as const,
}

/** Every booking and unfinished attempt from `from` to `to` (one light request for the whole range). */
export function useBookingCalendar(from: string, to: string, theatre = '') {
  return useQuery({
    queryKey: calendarKeys.range(from, to, theatre),
    queryFn: ({ signal }) => api.get<CalendarRange>('/bookings/calendar', { from, to, theatre }, signal),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000, // holds expire and new bookings arrive
  })
}

/** One entry's details, for the side panel; only fetched while it is open. */
export function useCalendarEntry(entry: { type: CalendarEntryType; refId: string } | null) {
  return useQuery({
    queryKey: entry ? calendarKeys.entry(entry.type, entry.refId) : [...calendarKeys.all, 'entry', 'none'],
    queryFn: ({ signal }) => api.get<{ entry: CalendarEntryDetail }>(`/bookings/calendar/${entry!.type}/${entry!.refId}`, undefined, signal).then((r) => r.entry),
    enabled: Boolean(entry),
  })
}

/** Deletes a "tried, not booked" entry (an unfinished form, or a failed booking that never took money). */
export function useDeleteCalendarEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entry: { type: CalendarEntryType; refId: string }) => api.delete(`/bookings/calendar/${entry.type}/${entry.refId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: calendarKeys.all }),
  })
}
