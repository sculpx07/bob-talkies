/*
 * Staff notifications (the bell). Mirrors bob-admin src/constants/staffNotification.js and
 * the /staff-notifications endpoints. Which events a person gets is decided by the backend
 * from their role's permissions, so nothing here checks permissions.
 */

export type StaffEvent =
  | 'booking.confirmed'
  | 'booking.cancelled'
  | 'booking.changed_by_customer'
  | 'payment.received'
  | 'payment.refund_needed'
  | 'refund.processed'
  | 'refund.failed'
  | 'lead.created'

export type NotificationLevel = 'info' | 'success' | 'warning' | 'critical'

export interface StaffNotification {
  id: string
  event: StaffEvent
  level: NotificationLevel
  title: string
  body: string
  /** where it opens in the admin panel, e.g. /bookings/<id>; '' = nowhere */
  link: string
  entity: { kind: string; id: string | null }
  readAt: string | null
  createdAt: string
}

export interface NotificationList {
  notifications: StaffNotification[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
  /** unread count over all of the user's notifications (not just this page) */
  unread: number
}

export interface NotificationListParams {
  page?: number
  limit?: number
  unread?: boolean
  event?: StaffEvent
}

export interface NotificationPreference {
  key: StaffEvent
  group: string
  label: string
  description: string
  level: NotificationLevel
  enabled: boolean
}

/** "WhatsApp alerts": their own switch for the WhatsApp automations sent to staff ("Staff gets a notification"). */
export interface WhatsappPreference {
  /** WhatsApp can be sent at all (Sculpx CRM connected) */
  available: boolean
  /** their own switch: on unless they turned it off */
  enabled: boolean
  /** they get messages now: a number, and not switched off */
  active: boolean
  /** their WhatsApp number (set on the Staff screen) */
  mobile: string
  /** the switched-on WhatsApp automations for staff notifications (none = nothing is sent to staff) */
  automations: { id: string; label: string }[]
}
