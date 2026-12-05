import type { Pagination } from '@/admin/types/api'

/** Booking messages from bob-admin (src/models/notificationSettings.model.js). Secrets are never sent. */

export type NotifyChannel = 'email' | 'sms' | 'whatsapp'
export type CustomerEvent = 'booking_confirmed' | 'payment_received' | 'reminder' | 'booking_cancelled'
export type NotifyEvent = CustomerEvent | 'staff_new_booking'
export type LogStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped'

export interface EmailMessage { enabled: boolean; subject: string; body: string }
export interface SmsMessage { enabled: boolean; text: string; dltTemplateId: string }
export interface WhatsappMessage { enabled: boolean; templateName: string; languageCode: string; params: string[] }
export interface MessageSet { email: EmailMessage; sms: SmsMessage; whatsapp: WhatsappMessage }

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
  whatsapp: {
    phoneNumberId: string
    apiVersion: string
    requireOptIn: boolean
    accessTokenHint: string
    hasAccessToken: boolean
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
  /** placeholder name -> example value */
  placeholders: Record<string, string>
  canStoreSecrets: boolean
  updatedAt: string | null
}

type DeepPartial<T> = { [K in keyof T]?: T[K] extends (infer U)[] ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K] }

/** PATCH body. Secrets are write-only: an empty value keeps the saved one. */
export type NotificationSettingsPatch = DeepPartial<{
  email: Omit<NotificationSettings['email'], 'passwordHint' | 'hasPassword' | 'ready'> & { password: string }
  whatsapp: Omit<NotificationSettings['whatsapp'], 'accessTokenHint' | 'hasAccessToken' | 'ready'> & { accessToken: string }
  sms: Omit<NotificationSettings['sms'], 'authTokenHint' | 'hasAuthToken' | 'ready'> & { authToken: string }
  messages: Record<CustomerEvent, MessageSet>
  reminderHours: number
  staffAlert: NotificationSettings['staffAlert']
}>

export interface NotificationLogEntry {
  id: string
  booking: string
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
