import type { Pagination } from '@/admin/types/api'
import type { LogStatus } from '../notifications/types'

/** WhatsApp automations from bob-admin (src/constants/messageRules.js, src/models/messageRule.model.js). */

/** staff: a staff member's bell notification, sent to that staff member's own WhatsApp */
export type RuleSubject = 'booking' | 'refund' | 'lead' | 'reward' | 'otp' | 'staff' | 'draft' | 'broadcast'
export type FieldType = 'enum' | 'number' | 'text' | 'boolean'
export type RuleCategory = 'utility' | 'marketing'

export interface RuleCondition {
  field: string
  op: string
  value: string | number | string[] | null
}

export type ChangeAction = 'created' | 'changed'

export type RuleTrigger =
  | { kind: 'event'; event: string }
  /** when data changes: a record created, or a watched field changed (to one of `to`; empty = any) */
  | { kind: 'change'; record: RuleSubject; action: ChangeAction; field?: string | null; to?: string[] }
  | { kind: 'schedule'; anchor: string; offsetMinutes: number }

export interface MessageRule {
  id: string
  /** the message's key in Sculpx CRM (where its template is chosen); never changes */
  key: string
  label: string
  description: string
  category: RuleCategory
  subject: RuleSubject
  trigger: {
    kind: 'event' | 'change' | 'schedule'
    event: string | null
    anchor: string | null
    offsetMinutes: number
    record: RuleSubject | null
    action: ChangeAction | null
    field: string | null
    to: string[]
  }
  conditions: RuleCondition[]
  requireOptIn: boolean
  enabled: boolean
  last30Days: { sent: number; failed: number; skipped: number }
  updatedAt: string
}

export interface RuleField {
  key: string
  label: string
  type: FieldType
  options?: string[]
}

export interface RuleVariable {
  name: string
  label?: string
  example?: string
}

/** What the form offers, from the server (new events / fields need no frontend change). */
export interface RuleOptions {
  /** direct: sent at once by its flow (the login OTP): no conditions, no opt-in, one switched on */
  events: { key: string; label: string; subject: RuleSubject; direct?: boolean }[]
  anchors: { key: string; label: string }[]
  /** when data changes: per record, the fields that can be watched */
  watch: Partial<Record<RuleSubject, RuleField[]>>
  subjects: Record<RuleSubject, { variables: RuleVariable[]; fields: RuleField[] }>
  ops: Record<FieldType, string[]>
  valuelessOps: string[]
  reservedKeys: string[]
  limits: { offsetMaxMinutes: number; lateMinutes: number; conditionsMax: number }
}

/** Where WhatsApp setup stands (GET /message-rules → setup). */
export interface WhatsappSetup {
  crmConnected: boolean
  crmCheck: { at: string; ok: boolean; message: string } | null
  messagesSync: { at: string; ok: boolean; message: string; count: number } | null
  otpProvider: string
  otpViaWhatsapp: boolean
  /** WhatsApp OTPs can go out now: CRM connected and a login OTP automation on */
  otpReady: boolean
  otpNote: string
  /** every message the CRM is told about: one per automation (nothing is built in) */
  messages: { key: string; label: string; source: 'login' | 'automation'; on: boolean }[]
}

export interface RuleInput {
  key?: string
  label: string
  description: string
  category: RuleCategory
  trigger: RuleTrigger
  conditions: RuleCondition[]
  requireOptIn: boolean
  enabled: boolean
}

/** what WhatsApp reported after sending */
export type DeliveryStatus = 'delivered' | 'read' | 'failed'
export type RuleLogStatus = LogStatus | DeliveryStatus

export interface RuleLogEntry {
  id: string
  rule: string
  ruleKey: string
  subjectType: RuleSubject
  subjectId: string
  subjectLabel: string
  to: string
  status: LogStatus
  attempts: number
  error: string
  sentAt: string | null
  deliveryStatus?: DeliveryStatus | ''
  createdAt: string
}

export interface RuleLogPage {
  entries: RuleLogEntry[]
  pagination: Pagination
}

export interface RuleLogParams {
  page?: number
  limit?: number
  rule?: string
  status?: RuleLogStatus
}
