import type { Pagination } from '@/admin/types/api'

/** Broadcasts from bob-admin (src/services/broadcasts). */

export type BroadcastChannel = 'whatsapp' | 'email'
export type BroadcastStatus = 'scheduled' | 'preparing' | 'sending' | 'done' | 'cancelled'
export type RecipientStatus = 'waiting' | 'sent' | 'delivered' | 'read' | 'failed' | 'skipped'

export interface Audience {
  group: string
  /** how many days back, today included */
  days: number
  theatre: string | null
  occasion: string
}

export interface Broadcast {
  id: string
  name: string
  channel: BroadcastChannel
  status: BroadcastStatus
  audience: Omit<Audience, 'theatre'> & { theatre: { id: string; name: string } | null }
  /** WhatsApp */
  ruleLabel: string
  /** email */
  subject: string
  body: string
  scheduledAt: string
  finishedAt: string | null
  error: string
  createdBy: { name: string } | null
  counts: Record<RecipientStatus | 'total', number>
}

export interface Recipient {
  id: string
  name: string
  to: string
  shownStatus: RecipientStatus
  error: string
  sentAt: string | null
}

export interface BroadcastOptions {
  audiences: { value: string; label: string }[]
  templates: { id: string; label: string; description: string }[]
  variables: { name: string; label: string; example: string }[]
  whatsappReady: boolean
  emailReady: boolean
}

export interface AudiencePreview {
  count: number
  tooMany: boolean
  limit: number
  left: { noContact: number; repeated: number; refused: number }
  sample: string[]
}

export type NewBroadcast = { name: string; audience: Audience; scheduledAt?: string } & (
  | { channel: 'whatsapp'; template: string }
  | { channel: 'email'; subject: string; body: string }
)

export interface BroadcastList { broadcasts: Broadcast[]; pagination: Pagination }
export interface RecipientList { recipients: Recipient[]; pagination: Pagination }
