import type { Pagination } from '@/admin/types/api'

export type AbandonedStatus = 'abandoned' | 'payment_failed' | 'payment_pending' | 'confirmed'

export interface AbandonedRecord {
  id: string
  status: AbandonedStatus
  name: string
  /** digits as typed; may be incomplete */
  mobile: string
  email: string
  occasion: string
  date: string
  theatreName: string
  slot: string
  guests: number | null
  kids: number | null
  step: number
  stepLabel: string
  startedAt: string
  lastActivityAt: string
  /** booking forms merged into this row */
  attempts: number
  utmSource: string
  utmMedium: string
  utmCampaign: string
  booking: { id: string; bookingNumber: string } | null
}

export interface AbandonedFilters {
  from: string
  to: string
  theatre?: string
  occasion?: string
  step?: string
  status?: string
  search?: string
}

export interface AbandonedList {
  records: AbandonedRecord[]
  counts: Record<AbandonedStatus, number>
  occasions: string[]
  pagination: Pagination
}
