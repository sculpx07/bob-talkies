import type { BadgeTone } from '@/admin/components/ui'
import type { AuditAction, AuditEntry } from './types'

export const ACTIONS: Record<AuditAction, { label: string; tone: BadgeTone }> = {
  create: { label: 'Created', tone: 'success' },
  update: { label: 'Changed', tone: 'brand' },
  delete: { label: 'Deleted', tone: 'danger' },
  export: { label: 'Downloaded', tone: 'warning' },
  signin: { label: 'Signed in', tone: 'neutral' },
  signin_failed: { label: 'Failed sign-in', tone: 'danger' },
  signout: { label: 'Signed out', tone: 'neutral' },
  signout_all: { label: 'Signed out everywhere', tone: 'neutral' },
  password_change: { label: 'Password changed', tone: 'warning' },
  denied: { label: 'Refused', tone: 'danger' },
}

/** "gstPercent" / "addon-categories" -> "Gst percent" / "Addon categories" */
export const words = (text: string) => {
  const spaced = text.replace(/[-_]/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

export const fieldName = (path: string) => path.split('.').map(words).join(' › ')

export function showValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

/** What the entry was about, in one line. */
export function summary(e: AuditEntry): string {
  if (e.area === 'auth') return '—'
  const first = e.changes[0]
  if (first) {
    const name = `${words(first.entity)}${first.label ? ` “${first.label}”` : ''}`
    return e.changes.length > 1 ? `${name} and ${e.changes.length - 1} more` : name
  }
  // nothing was compared (a bulk reorder, an upload, a download): say which request it was
  return `${words(e.area)} · ${e.method} ${e.path}`
}
