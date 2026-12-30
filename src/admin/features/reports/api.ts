import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import { saveBlob } from '@/admin/lib/utils/download'
import type { BookingStatus } from '@/admin/features/bookings/types'
import type { BookingReportQuery, BookingType, ReportOverview, ReportRange, ReportSummary, ReportTable, WebsiteReport } from './types'

export const reportKeys = {
  all: ['reports'] as const,
  overview: () => [...reportKeys.all, 'overview'] as const,
  summary: (range: ReportRange) => [...reportKeys.all, 'summary', range] as const,
  bookings: (query: BookingReportQuery) => [...reportKeys.all, 'bookings', query] as const,
  website: (range: ReportRange) => [...reportKeys.all, 'website', range] as const,
}

/** "bob-bookings-offline-2026-12-01-to-2026-12-31.csv", like the backend names it. */
const fileName = (name: string, { from, to, type }: { from: string; to: string; type?: BookingType }, extension: string) =>
  `${[name, type, from, 'to', to].filter(Boolean).join('-')}.${extension}`

/** Dashboard numbers: today, the next 7 days, unpaid upcoming bookings. */
export function useReportOverview() {
  return useQuery({
    queryKey: reportKeys.overview(),
    queryFn: () => api.get<ReportOverview>('/reports/overview'),
    refetchInterval: 60_000,
  })
}

export function useReportSummary(range: ReportRange, enabled = true) {
  return useQuery({
    queryKey: reportKeys.summary(range),
    queryFn: ({ signal }) => api.get<ReportSummary>('/reports/summary', { ...range }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Website visits, pages, sources, booking funnel and WhatsApp / call clicks. */
export function useWebsiteReport(range: Pick<ReportRange, 'from' | 'to'>, enabled = true) {
  return useQuery({
    queryKey: reportKeys.website(range),
    queryFn: ({ signal }) => api.get<WebsiteReport>('/reports/website', { ...range }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Converted, held and lost bookings, billing, slots, channels and payments, as tables. */
export function useBookingReport(query: BookingReportQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.bookings(query),
    queryFn: ({ signal }) => api.get<{ tables: ReportTable[] }>('/reports/bookings', { ...query }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Downloads the booking report as an Excel file. */
export function useExportBookingReport() {
  return useMutation({
    mutationFn: async (query: BookingReportQuery) =>
      saveBlob(await api.download('/reports/bookings.xlsx', { ...query }), fileName('bob-booking-report', query, 'xlsx')),
  })
}

/** Downloads the bookings in a range as a CSV file. */
export function useExportBookings() {
  return useMutation({
    mutationFn: async ({ status, ...range }: ReportRange & { status?: BookingStatus[] }) => {
      const blob = await api.download('/reports/bookings.csv', { ...range, status })
      saveBlob(blob, fileName('bob-bookings', range, 'csv'))
    },
  })
}
