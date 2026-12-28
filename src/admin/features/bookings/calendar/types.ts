import type { UserRef } from '@/admin/types/api'
import type { BookingSource, BookingStatus, PaymentMethod, PaymentStatus } from '../types'

/** bob-admin constants/bookingCalendar.js */
export type CalendarEntryType = 'booking' | 'draft'
export type CalendarLook = 'booked' | 'held' | 'completed' | 'no_show' | 'cancelled' | 'tried'

/** One card on the calendar: a booking (any status) or an unfinished website booking form. */
export interface CalendarEntry {
  /** "booking:<id>" | "draft:<id>" */
  id: string
  type: CalendarEntryType
  refId: string
  look: CalendarLook
  /** the booking's status, or UNFINISHED_FORM */
  status: BookingStatus | 'UNFINISHED_FORM'
  date: string
  slotId: string
  startTime: string
  endTime: string
  theatreId: string
  theatreName: string
  customerName: string
  /** '' when an unfinished form has no full number */
  customerMobile: string
  guests: number | null
  occasion: string
  at: string
  // bookings only
  packageName?: string
  bookingNumber?: string
  source?: BookingSource
  createdBy?: UserRef | null
  totalPaise?: number
  amountPaidPaise?: number
  balanceDuePaise?: number
  paymentStatus?: PaymentStatus
  holdExpiresAt?: string | null
  // unfinished forms only: furthest step reached
  step?: number
}

export interface CalendarRange {
  from: string
  to: string
  theatres: Array<{ id: string; name: string }>
  entries: CalendarEntry[]
}

type NameQty = { name: string; quantity: number }

/** GET /bookings/calendar/:type/:id */
export interface CalendarEntryDetail extends CalendarEntry {
  customerEmail: string
  kids: number
  marketingSource: string
  createdAt: string
  // bookings
  decoration?: boolean
  addons?: NameQty[]
  food?: NameQty[]
  packageAddons?: NameQty[]
  coupon?: { code: string; discountPaise: number } | null
  celebrationNames?: Array<{ label: string; name: string }>
  specialInstructions?: string
  cakeRequest?: string
  addonRequest?: string
  internalNotes?: string
  refundedPaise?: number
  payments?: Array<{ amountPaise: number; method: PaymentMethod; reference: string; receivedAt: string }>
  cancellation?: { reason: string; at: string } | null
  confirmedAt?: string | null
  completedAt?: string | null
  // unfinished forms
  addonCount?: number
  foodCount?: number
  couponCode?: string
  personalMessage?: string
  leadId?: string | null
  /** the lead's page in Sculpx CRM ('' until the CRM sends it back) */
  crmLeadUrl?: string
  /** the CRM's leads list, for a lead it has no page for yet */
  crmLeadsUrl?: string
}
