import type { MessageRule, RuleCondition, RuleOptions, RuleSubject } from './types'

/** Words for the automations screen (pure, no React). */

export const SUBJECT_LABELS: Record<RuleSubject, string> = {
  booking: 'Bookings',
  refund: 'Refunds',
  lead: 'Enquiries',
  reward: 'BOB Points',
  otp: 'Login',
  staff: 'Staff',
  draft: 'Unfinished bookings',
  broadcast: 'Broadcasts',
}

export const OP_LABELS: Record<string, string> = {
  in: 'is any of',
  not_in: 'is none of',
  gt: 'more than',
  gte: 'at least',
  lt: 'less than',
  lte: 'at most',
  eq: 'equals',
  ne: 'is not',
  is: 'is',
  is_not: 'is not',
  contains: 'contains',
  is_empty: 'is empty',
  is_not_empty: 'is not empty',
  is_true: 'is yes',
  is_false: 'is no',
}

/** "MAJOR_VALUE" / "partially_paid" -> "Partially paid" */
export const words = (v: string) => v.replace(/[._-]+/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())

export const UNITS = [
  { value: 'minutes', label: 'minutes', minutes: 1 },
  { value: 'hours', label: 'hours', minutes: 60 },
  { value: 'days', label: 'days', minutes: 1440 },
] as const
export type Unit = (typeof UNITS)[number]['value']

/** -2880 -> { amount: 2, unit: 'days', before: true } (the largest unit that divides it) */
export function splitOffset(offsetMinutes: number): { amount: number; unit: Unit; before: boolean } {
  const abs = Math.abs(offsetMinutes)
  const unit = [...UNITS].reverse().find((u) => abs % u.minutes === 0 && abs >= u.minutes) ?? UNITS[0]
  return { amount: abs / unit.minutes, unit: unit.value, before: offsetMinutes < 0 }
}

export function joinOffset(amount: number, unit: Unit, before: boolean): number {
  const minutes = Math.round(Math.max(0, amount) * (UNITS.find((u) => u.value === unit)?.minutes ?? 1))
  return before ? -minutes : minutes
}

const offsetText = (m: number) => {
  if (m === 0) return 'at'
  const { amount, unit, before } = splitOffset(m)
  return `${amount} ${amount === 1 ? unit.replace(/s$/, '') : unit} ${before ? 'before' : 'after'}`
}

/** "When a booking is confirmed" / "2 days before Slot start" */
export function triggerText(rule: Pick<MessageRule, 'trigger'>, options: RuleOptions): string {
  const t = rule.trigger
  if (t.kind === 'event') return options.events.find((e) => e.key === t.event)?.label ?? String(t.event)
  if (t.kind === 'change' && t.record) {
    const record = SUBJECT_LABELS[t.record]
    if (t.action === 'created') return `${record}: new one created`
    const field = options.watch[t.record]?.find((f) => f.key === t.field)
    const to = t.to?.length ? ` to ${t.to.map((v) => (field?.type === 'boolean' ? (v === 'true' ? 'Yes' : 'No') : words(v))).join(' or ')}` : ''
    return `${record}: ${field?.label ?? t.field} changed${to}`
  }
  const anchor = options.anchors.find((a) => a.key === t.anchor)?.label ?? String(t.anchor)
  return `${offsetText(t.offsetMinutes)} ${anchor.toLowerCase()}`.replace(/^at /, 'At ').replace(/^\w/, (c) => c.toUpperCase())
}

/** "Balance due (₹) more than 0" */
export function conditionText(c: RuleCondition, subject: RuleSubject, options: RuleOptions): string {
  const field = options.subjects[subject].fields.find((f) => f.key === c.field)
  const value = Array.isArray(c.value) ? c.value.map(words).join(', ') : c.value == null ? '' : String(c.value)
  return `${field?.label ?? c.field} ${OP_LABELS[c.op] ?? c.op}${value ? ` ${value}` : ''}`
}

/** A CRM key from the name: "Invoice reminder" for bookings -> "booking.invoice_reminder" */
export function keyFromLabel(label: string, subject: RuleSubject): string {
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40)
  return slug ? `${subject}.${slug}` : ''
}

export const KEY_RE = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/
