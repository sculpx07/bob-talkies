import type { ReactNode } from 'react'
import { AlertTriangle, BadgeCheck, CalendarCheck2, CalendarClock, CalendarX2, IndianRupee, MessageSquarePlus, RotateCcw } from 'lucide-react'
import type { NotificationLevel, StaffEvent } from './types'

/** How each event looks: one place for the bell, the page and (later) push. */
export const EVENT_META: Record<StaffEvent, { label: string; icon: ReactNode }> = {
  'booking.confirmed': { label: 'Booking confirmed', icon: <CalendarCheck2 /> },
  'booking.cancelled': { label: 'Booking cancelled', icon: <CalendarX2 /> },
  'booking.changed_by_customer': { label: 'Booking changed by the customer', icon: <CalendarClock /> },
  'payment.received': { label: 'Payment received', icon: <IndianRupee /> },
  'payment.refund_needed': { label: 'Refund needed', icon: <AlertTriangle /> },
  'refund.processed': { label: 'Refund completed', icon: <BadgeCheck /> },
  'refund.failed': { label: 'Refund failed', icon: <RotateCcw /> },
  'lead.created': { label: 'New enquiry', icon: <MessageSquarePlus /> },
}

/** The icon circle's colours per urgency. */
export const LEVEL_STYLE: Record<NotificationLevel, string> = {
  info: 'bg-sky-50 text-sky-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  critical: 'bg-red-50 text-red-600',
}

export const eventLabel = (event: StaffEvent) => EVENT_META[event]?.label ?? event
