import type { BadgeTone } from '@/admin/components/ui'
import type { Broadcast, BroadcastStatus, RecipientStatus } from './types'

export const AUDIENCE_LABELS: Record<string, string> = {
  abandoned: 'Abandoned bookings',
  payment_failed: 'Payment failed',
  booked: 'Confirmed bookings',
  completed: 'Completed celebrations',
  enquired: 'Enquiries that did not book',
}

export const CHANNEL_LABELS = { whatsapp: 'WhatsApp', email: 'Email' } as const

export const STATUS: Record<BroadcastStatus, { label: string; tone: BadgeTone }> = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  preparing: { label: 'Starting', tone: 'info' },
  sending: { label: 'Sending', tone: 'warning' },
  done: { label: 'Finished', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export const RECIPIENT_STATUS: Record<RecipientStatus, { label: string; tone: BadgeTone }> = {
  waiting: { label: 'Waiting', tone: 'neutral' },
  sent: { label: 'Sent', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'success' },
  read: { label: 'Read', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  skipped: { label: 'Not sent', tone: 'warning' },
}

/** "Abandoned bookings, last 7 days, Delight" */
export function audienceText({ group, days, theatre, occasion }: Broadcast['audience']): string {
  const period = days === 1 ? 'today' : `last ${days} days`
  return [AUDIENCE_LABELS[group] ?? group, period, theatre?.name, occasion.replace(/-/g, ' ')].filter(Boolean).join(', ')
}
