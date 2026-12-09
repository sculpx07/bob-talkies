import { Mail, MessageSquare, Smartphone } from 'lucide-react'
import { ApiError, errorMessage } from '@/admin/lib/api/errors'
import type { BadgeTone } from '@/admin/components/ui'
import type { CustomerEvent, LogStatus, NotifyChannel, NotifyEvent } from './types'

export const EVENT_LABELS: Record<NotifyEvent, string> = {
  booking_confirmed: 'Booking confirmed',
  payment_received: 'Payment received',
  reminder: 'Reminder',
  booking_cancelled: 'Booking cancelled',
  staff_new_booking: 'Staff alert',
}

export const CHANNEL_LABELS: Record<NotifyChannel, string> = { email: 'Email', sms: 'SMS', whatsapp: 'WhatsApp' }

/**
 * The message key each WhatsApp message has in Sculpx CRM, where its template is chosen
 * (bob-admin src/constants/crmMessages.js).
 */
export const CRM_MESSAGE_KEYS: Record<CustomerEvent, string> = {
  booking_confirmed: 'booking.confirmed',
  payment_received: 'booking.payment_received',
  reminder: 'booking.reminder',
  booking_cancelled: 'booking.cancelled',
}

/** Where the WhatsApp templates are chosen, in the CRM's words. */
export const CRM_TEMPLATES_PATH = 'Sculpx CRM → Lead Sources → Connected apps → WhatsApp messages'

export const CHANNEL_ICONS: Record<NotifyChannel, typeof Mail> = { email: Mail, sms: Smartphone, whatsapp: MessageSquare }

export const STATUS: Record<LogStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Waiting', tone: 'neutral' },
  sending: { label: 'Sending', tone: 'info' },
  sent: { label: 'Sent', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  skipped: { label: 'Not sent', tone: 'warning' },
}

/** Field problems of a failed save ("messages.reminder.sms.enabled: Set up SMS first") in plain words. */
export function saveProblems(err: unknown): string {
  if (err instanceof ApiError && Object.keys(err.fieldErrors).length) return Object.values(err.fieldErrors).join(' · ')
  return errorMessage(err)
}
