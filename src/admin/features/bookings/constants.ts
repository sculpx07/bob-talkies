import type { BadgeTone } from '@/admin/components/ui'
import type { BookingSource, BookingStatus, PaymentMethod, PaymentStatus } from './types'

/** How each booking status is shown (labels match what staff say, tones match urgency). */
export const BOOKING_STATUS_BADGE: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  SLOT_HELD: { label: 'Held', tone: 'warning' },
  PAYMENT_PENDING: { label: 'Payment pending', tone: 'warning' },
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  COMPLETED: { label: 'Completed', tone: 'brand' },
  NO_SHOW: { label: 'No-show', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  FAILED: { label: 'Failed', tone: 'neutral' },
}

export const PAYMENT_STATUS_BADGE: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  unpaid: { label: 'Unpaid', tone: 'danger' },
  partially_paid: { label: 'Part paid', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  refunded: { label: 'Refunded', tone: 'warning' },
}

/** Statuses that keep a slot taken (same as the backend's OCCUPYING_STATUSES). */
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ['SLOT_HELD', 'PAYMENT_PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW']

/** Statuses whose details, extras and time can still be changed (backend EDITABLE_STATUSES). */
export const EDITABLE_STATUSES: BookingStatus[] = ['SLOT_HELD', 'PAYMENT_PENDING', 'CONFIRMED']

/** Allowed status changes (backend STATUS_TRANSITIONS). */
export const STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  SLOT_HELD: ['PAYMENT_PENDING', 'CONFIRMED', 'CANCELLED', 'FAILED'],
  PAYMENT_PENDING: ['CONFIRMED', 'CANCELLED', 'FAILED'],
  CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
  COMPLETED: [],
  NO_SHOW: [],
  CANCELLED: [],
  FAILED: [],
}

export const canMoveTo = (from: BookingStatus, to: BookingStatus) => STATUS_TRANSITIONS[from].includes(to)

/** Payments can be recorded on these (backend PAYABLE). */
export const PAYABLE_STATUSES: BookingStatus[] = ['SLOT_HELD', 'PAYMENT_PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW']

/** Where a booking came from (bob-admin BOOKING_SOURCE_LABELS). */
export const SOURCE_LABELS: Record<BookingSource, string> = {
  website: 'Website',
  meta: 'Meta',
  walk_in: 'Walk-in',
  phone: 'Inbound call',
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  landing_popup: 'Landing popup',
  website_form: 'Website horizontal form',
  website_popup: 'New website popup',
  chatbot: 'Chatbot',
  wa_meta: 'WA Meta',
  wa_google: 'WA Google inbound message',
  collect_chat: 'Collect Chat',
  reference: 'Reference',
  admin: 'Admin',
}

/** Made by staff: every source except the website. */
export const isManualSource = (source?: BookingSource) => Boolean(source) && source !== 'website'

/** "5 online · 3 offline": how many of the bookings were made on the website, and how many added by staff. */
export const onlineOffline = (online: number, all: number) => `${online} online · ${all - online} offline`

/** "Booked via" on a manual booking, in this order (bob-admin STAFF_BOOKING_SOURCES). */
export const STAFF_BOOKING_SOURCES = [
  'meta', 'walk_in', 'phone', 'whatsapp', 'facebook', 'landing_popup', 'website_form',
  'website_popup', 'chatbot', 'wa_meta', 'wa_google', 'collect_chat', 'reference',
] as const satisfies readonly BookingSource[]

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  ne: 'N.E',
  c_upi: 'C.UPI',
  l_upi: 'L UPI',
  bp: 'B.P',
  swipe_credit: 'Swipe credit',
  swipe_debit: 'Swipe debit',
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
  bank_transfer: 'Bank transfer',
  online: 'Online (gateway)',
}

/** Every method staff may record by hand, older ones included (online comes from the payment gateway). */
export const MANUAL_PAYMENT_METHODS = ['ne', 'c_upi', 'l_upi', 'bp', 'swipe_credit', 'swipe_debit', 'cash', 'upi', 'card', 'bank_transfer'] as const

/** What staff are offered when recording a payment, in this order (bob-admin STAFF_PAYMENT_METHODS). */
export const STAFF_PAYMENT_METHODS = ['ne', 'c_upi', 'l_upi', 'bp', 'swipe_credit', 'swipe_debit', 'cash'] as const

export const STAFF_PAYMENT_METHOD_OPTIONS = STAFF_PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))

export const STATUS_FILTER_OPTIONS: Array<{ value: string; label: string; statuses: BookingStatus[] }> = [
  { value: 'upcoming', label: 'Active (held + confirmed)', statuses: ['SLOT_HELD', 'PAYMENT_PENDING', 'CONFIRMED'] },
  { value: 'held', label: 'Held / payment pending', statuses: ['SLOT_HELD', 'PAYMENT_PENDING'] },
  { value: 'confirmed', label: 'Confirmed', statuses: ['CONFIRMED'] },
  { value: 'completed', label: 'Completed', statuses: ['COMPLETED'] },
  { value: 'no_show', label: 'No-show', statuses: ['NO_SHOW'] },
  { value: 'cancelled', label: 'Cancelled', statuses: ['CANCELLED'] },
  { value: 'failed', label: 'Failed', statuses: ['FAILED'] },
]
