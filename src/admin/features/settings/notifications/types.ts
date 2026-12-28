import type { Pagination } from '@/admin/types/api'

/** Booking messages from bob-admin (src/models/notificationSettings.model.js). Secrets are never sent. */

export type NotifyChannel = 'email' | 'sms' | 'whatsapp'
export type CustomerEvent = 'booking_confirmed' | 'payment_received' | 'reminder' | 'booking_cancelled' | 'payment_failed'
export type NotifyEvent = CustomerEvent | 'staff_new_booking' | 'abandoned_booking'
export type LogStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped'

export interface EmailMessage { enabled: boolean; subject: string; body: string }
export interface SmsMessage { enabled: boolean; text: string; dltTemplateId: string }
/** Email and SMS. WhatsApp messages are WhatsApp automations (Settings → WhatsApp automations). */
export interface MessageSet { email: EmailMessage; sms: SmsMessage }

export interface NotificationSettings {
  email: {
    host: string
    port: number
    secure: boolean
    user: string
    fromName: string
    fromEmail: string
    passwordHint: string
    hasPassword: boolean
    ready: boolean
  }
  sms: {
    authId: string
    senderId: string
    dltEntityId: string
    authTokenHint: string
    hasAuthToken: boolean
    ready: boolean
  }
  messages: Record<CustomerEvent, MessageSet>
  reminderHours: number
  staffAlert: { enabled: boolean; emails: string[]; subject: string; body: string }
  /** reminders for unfinished website bookings */
  abandoned: { enabled: boolean; delayMinutes: number[]; email: EmailMessage }
  abandonedPlaceholders: Record<string, string>
  /** placeholder name -> example value */
  placeholders: Record<string, string>
  canStoreSecrets: boolean
  updatedAt: string | null
}

type DeepPartial<T> = { [K in keyof T]?: T[K] extends (infer U)[] ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K] }

/** PATCH body. Secrets are write-only: an empty value keeps the saved one. */
export type NotificationSettingsPatch = DeepPartial<{
  email: Omit<NotificationSettings['email'], 'passwordHint' | 'hasPassword' | 'ready'> & { password: string }
  sms: Omit<NotificationSettings['sms'], 'authTokenHint' | 'hasAuthToken' | 'ready'> & { authToken: string }
  messages: Record<CustomerEvent, MessageSet>
  reminderHours: number
  staffAlert: NotificationSettings['staffAlert']
  abandoned: NotificationSettings['abandoned']
}>

export interface NotificationLogEntry {
  id: string
  /** null for an unfinished-booking reminder */
  booking: string | null
  bookingNumber: string
  event: NotifyEvent
  channel: NotifyChannel
  to: string
  status: LogStatus
  attempts: number
  error: string
  nextAttemptAt: string | null
  sentAt: string | null
  createdAt: string
}

export interface NotificationLogPage {
  entries: NotificationLogEntry[]
  pagination: Pagination
}

export interface NotificationLogParams {
  page?: number
  limit?: number
  booking?: string
  status?: LogStatus
}
