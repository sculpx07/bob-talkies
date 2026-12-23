import type { ListParams } from '@/admin/types/api'

export type AuditAction =
  | 'create' | 'update' | 'delete' | 'export' | 'signin' | 'signin_failed' | 'signout' | 'signout_all' | 'password_change' | 'denied'

export interface AuditChange {
  entity: string
  entityId: string
  label: string
  op: 'create' | 'update' | 'delete'
  fields: { path: string; from: unknown; to: unknown }[]
}

export interface AuditEntry {
  id: string
  actor: string | null
  actorName: string
  actorEmail: string
  actorRole: string
  action: AuditAction
  area: string
  method: string
  path: string
  status: number
  changes: AuditChange[]
  ip: string
  userAgent: string
  createdAt: string
}

export interface AuditListParams extends ListParams {
  actor?: string
  action?: string
  area?: string
  from?: string
  to?: string
}
