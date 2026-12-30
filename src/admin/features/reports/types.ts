import type { BookingListItem, BookingSource, PaymentMethod } from '@/admin/features/bookings/types'
import type { LeadSource } from '@/admin/features/leads/types'

/** online = booked by the customer on the website; offline = added by staff */
export type BookingType = 'online' | 'offline'

export interface ReportRange {
  from: string
  to: string
  theatre?: string
  /** omitted = online and offline together */
  type?: BookingType
}

/** Reports → Bookings: the dates are the celebration date, or the day the booking was made. */
export interface BookingReportQuery extends ReportRange {
  dateBy: 'event' | 'booked'
}

export type ReportCellType = 'text' | 'int' | 'money' | 'percent' | 'date' | 'datetime'
export type ReportCell = string | number | null

/** A table made by the backend (bob-admin utils/reportWorkbook.js); the Excel file holds the same ones. */
export interface ReportTable {
  key: string
  title: string
  note?: string
  columns: { header: string; group?: string; type?: ReportCellType }[]
  /** the first rows only; rowCount is how many the Excel file has */
  rows: ReportCell[][]
  rowCount: number
  totals?: ReportCell[]
}

export interface ReportTotals {
  bookings: number
  revenuePaise: number
  paidPaise: number
  outstandingPaise: number
  collectedPaise: number
  averageOrderPaise: number
  guests: number
  discountPaise: number
  gstPaise: number
  addonsPaise: number
  foodPaise: number
  cancelled: number
  cancellationRate: number
  noShows: number
  noShowRate: number
  sellableSlots: number
  occupancy: number
}

/** One of the two kinds of booking, next to the other in the sales report. */
export type TypeTotals = Pick<ReportTotals, 'bookings' | 'revenuePaise' | 'collectedPaise' | 'averageOrderPaise' | 'outstandingPaise' | 'guests' | 'cancelled'>

export interface DailyPoint {
  date: string
  bookings: number
  onlineBookings: number
  revenuePaise: number
  collectedPaise: number
}

export interface GroupRow<K = string> {
  key: K
  bookings: number
  onlineBookings: number
  revenuePaise: number
}

export interface ReportSummary {
  range: { from: string; to: string; days: number; theatre: string | null; type: BookingType | null }
  previousRange: { from: string; to: string }
  totals: ReportTotals
  /** always both, whatever type is chosen */
  byType: Record<BookingType, TypeTotals>
  previous: Pick<ReportTotals, 'bookings' | 'revenuePaise' | 'collectedPaise' | 'averageOrderPaise' | 'guests' | 'cancellationRate'>
  daily: DailyPoint[]
  byTheatre: { theatre: { id: string; name: string; isActive: boolean }; bookings: number; onlineBookings: number; revenuePaise: number; sellableSlots: number; occupancy: number }[]
  byOccasion: GroupRow<string | null>[]
  bySource: GroupRow<BookingSource>[]
  bySlotTime: GroupRow[]
  topAddons: { name: string; quantity: number; revenuePaise: number; bookings: number }[]
  topFood: { name: string; quantity: number; revenuePaise: number; bookings: number }[]
  offers: { code: string; uses: number; discountPaise: number; revenuePaise: number }[]
  paymentMethods: { method: PaymentMethod; amountPaise: number; count: number }[]
  leads: {
    received: number
    spam: number
    converted: number
    lost: number
    conversionRate: number
    avgFirstResponseMinutes: number | null
    bySource: { key: LeadSource; leads: number; converted: number; conversionRate: number }[]
  }
}

export type UnpaidBooking = Pick<
  BookingListItem,
  'id' | 'bookingNumber' | 'date' | 'slotStart' | 'slotEnd' | 'theatreName' | 'customer' | 'totalPaise' | 'amountPaidPaise' | 'balanceDuePaise' | 'paymentStatus' | 'status'
>

export interface ReportOverview {
  today: { date: string; bookings: number; onlineBookings: number; guests: number; revenuePaise: number; collectedPaise: number; sellableSlots: number; occupancy: number }
  nextDays: { date: string; bookings: number; onlineBookings: number; guests: number; sellableSlots: number; occupancy: number }[]
  activeHolds: number
  unpaidUpcoming: { count: number; amountPaise: number; bookings: UnpaidBooking[] }
}

/** Reports → Website (bob-admin services/websiteReport.service.js). Only visitors who did not decline cookies. */
export interface WebsiteReport {
  range: { from: string; to: string }
  totals: { visits: number; visitors: number; returningVisitors: number; newVisitors: number; whatsappClicks: number; callClicks: number }
  daily: { date: string; visits: number; visitors: number }[]
  topPages: { page: string; views: number; visits: number }[]
  entryPages: { page: string; visits: number }[]
  sources: { channel: string; source: string; medium: string; visits: number }[]
  /** visits reaching each booking step, then the bookings confirmed online */
  funnel: { step: string; label: string; count: number; ofStarted: number; dropOff: number }[]
  /** bookings confirmed in the same dates that staff added */
  offlineBookings: number
  contactClicks: { page: string; whatsapp: number; calls: number; total: number }[]
}
