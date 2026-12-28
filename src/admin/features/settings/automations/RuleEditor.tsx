import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Button, FormField, Input, Modal, SegmentedControl, Select, Switch, Textarea, useToast } from '@/admin/components/ui'
import { ApiError } from '@/admin/lib/api/errors'
import { saveProblems } from '../notifications/labels'
import { useCreateRule, useUpdateRule } from './api'
import { ConditionsEditor } from './ConditionsEditor'
import { EventPicker } from './EventPicker'
import { ChangePicker, type ChangeValue } from './ChangePicker'
import { joinOffset, KEY_RE, keyFromLabel, splitOffset, SUBJECT_LABELS, UNITS, type Unit } from './labels'
import type { MessageRule, RuleCategory, RuleCondition, RuleInput, RuleOptions, RuleSubject } from './types'

interface Draft {
  key: string
  keyTouched: boolean
  label: string
  description: string
  category: RuleCategory
  kind: 'event' | 'change' | 'schedule'
  event: string
  /** kind change */
  change: ChangeValue
  anchor: string
  amount: number
  unit: Unit
  before: boolean
  conditions: RuleCondition[]
  requireOptIn: boolean
  enabled: boolean
}

function toDraft(rule: MessageRule | null, options: RuleOptions): Draft {
  const t = rule?.trigger
  const off = splitOffset(t?.kind === 'schedule' ? t.offsetMinutes : -1440)
  return {
    key: rule?.key ?? '',
    keyTouched: Boolean(rule),
    label: rule?.label ?? '',
    description: rule?.description ?? '',
    category: rule?.category ?? 'utility',
    kind: t?.kind ?? 'event',
    event: t?.event ?? options.events[0]?.key ?? '',
    change: t?.kind === 'change' && t.record
      ? { record: t.record, action: t.action ?? 'created', field: t.field ?? '', to: t.to ?? [] }
      : { record: 'booking', action: 'changed', field: options.watch.booking?.[0]?.key ?? '', to: [] },
    anchor: t?.anchor ?? options.anchors[0]?.key ?? '',
    amount: off.amount,
    unit: off.unit,
    before: off.before,
    conditions: rule?.conditions ?? [],
    requireOptIn: rule?.requireOptIn ?? true,
    enabled: rule?.enabled ?? false,
  }
}

/** nothing to ask here: staff, unfinished forms (no tick box), and broadcasts (checked when sending) */
const NO_OPT_IN: RuleSubject[] = ['staff', 'draft', 'broadcast']

const subjectOf = (d: Draft, options: RuleOptions): RuleSubject =>
  d.kind === 'event' ? options.events.find((e) => e.key === d.event)?.subject ?? 'booking' : d.kind === 'change' ? d.change.record : 'booking'

/** Add / change an automation. `rule` null = new. */
export function RuleEditor({ open, onOpenChange, rule, options }: { open: boolean; onOpenChange: (o: boolean) => void; rule: MessageRule | null; options: RuleOptions }) {
  const toast = useToast()
  const create = useCreateRule()
  const update = useUpdateRule()
  const [d, setD] = useState<Draft>(() => toDraft(rule, options))
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => {
    if (open) {
      setD(toDraft(rule, options))
      setErrors({})
    }
  }, [open, rule, options])

  const subject = subjectOf(d, options)
  /** the login OTP: always sent, at once; nothing to filter */
  const direct = d.kind === 'event' && Boolean(options.events.find((e) => e.key === d.event)?.direct)
  const fields = options.subjects[subject].fields
  const variables = options.subjects[subject].variables
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))

  // a new rule's key follows its name and subject until it is edited by hand
  useEffect(() => {
    if (!rule && !d.keyTouched) setD((x) => ({ ...x, key: keyFromLabel(x.label, subjectOf(x, options)) }))
  }, [d.label, d.kind, d.event, d.change.record, d.keyTouched, rule, options])

  const changeTrigger = (next: Partial<Draft>) =>
    setD((x) => {
      const merged = { ...x, ...next }
      // conditions only make sense for the same subject
      return subjectOf(merged, options) === subjectOf(x, options) ? merged : { ...merged, conditions: [] }
    })


  const keyProblem = !rule && d.key && (!KEY_RE.test(d.key) ? 'Lower-case words joined by dots, e.g. booking.invoice_reminder' : options.reservedKeys.includes(d.key) ? 'Used by a built-in message' : '')

  const body = (): RuleInput => ({
    ...(!rule && { key: d.key }),
    label: d.label.trim(),
    description: d.description.trim(),
    category: d.category,
    trigger:
      d.kind === 'event'
        ? { kind: 'event', event: d.event }
        : d.kind === 'change'
          ? { kind: 'change', record: d.change.record, action: d.change.action, ...(d.change.action === 'changed' && { field: d.change.field, to: d.change.to }) }
          : { kind: 'schedule', anchor: d.anchor, offsetMinutes: joinOffset(d.amount, d.unit, d.before) },
    conditions: direct ? [] : d.conditions,
    requireOptIn: direct || NO_OPT_IN.includes(subject) ? false : d.requireOptIn,
    enabled: d.enabled,
  })

  const onError = (err: unknown) => {
    if (err instanceof ApiError) setErrors(err.fieldErrors)
    toast.error('Could not save', saveProblems(err))
  }
  const onSaved = () => {
    toast.success(rule ? 'Automation saved' : 'Automation added', rule ? undefined : 'Now choose its template in Sculpx CRM, then switch it on.')
    onOpenChange(false)
  }
  const save = () => (rule ? update.mutate({ id: rule.id, body: body() }, { onSuccess: onSaved, onError }) : create.mutate(body(), { onSuccess: onSaved, onError }))
  const saving = create.isPending || update.isPending
  const fieldError = (name: string) => errors[`body.${name}`] ?? errors[name]

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={rule ? `Edit: ${rule.label}` : 'New WhatsApp automation'}
      description="A WhatsApp message sent by Sculpx CRM when something happens or at a set time. Its wording is the template chosen for it in the CRM."
      footer={
        <>
          <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button className={PILL_BUTTON} onClick={save} loading={saving} disabled={d.label.trim().length < 2 || !d.key || Boolean(keyProblem)}>{rule ? 'Save' : 'Add automation'}</Button>
        </>
      }
    >
      <div className={`space-y-6 ${SOFT_MODAL}`}>
        <section className="grid gap-4 lg:grid-cols-2">
          <FormField label="Name" required error={fieldError('label')}>
            {(f) => <Input {...f} value={d.label} maxLength={100} onChange={(e) => set('label', e.target.value)} placeholder="e.g. Invoice reminder" />}
          </FormField>
          <FormField label="Message key in the CRM" hint={rule ? 'Cannot change: the CRM keeps the template under it' : 'Made from the name; the CRM lists the message under it'} error={keyProblem || fieldError('key')}>
            {(f) => <Input {...f} value={d.key} disabled={Boolean(rule)} spellCheck={false} onChange={(e) => setD((x) => ({ ...x, key: e.target.value.trim().toLowerCase(), keyTouched: true }))} />}
          </FormField>
          <FormField label="Note for staff" className="lg:col-span-2">
            {(f) => <Textarea {...f} rows={2} value={d.description} maxLength={400} onChange={(e) => set('description', e.target.value)} placeholder="What it is for (shown in the CRM too)" />}
          </FormField>
          <FormField label="WhatsApp category" hint="Marketing messages need a marketing template and the customer’s opt-in">
            {(f) => (
              <Select {...f} value={subject === 'broadcast' ? 'marketing' : d.category} disabled={subject === 'broadcast'} onChange={(e) => set('category', e.target.value as RuleCategory)}
                options={[{ value: 'utility', label: 'Utility (booking / payment updates)' }, { value: 'marketing', label: 'Marketing (offers, come back)' }]} />
            )}
          </FormField>
        </section>

        <section className="space-y-3 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-800">When</h3>
          <SegmentedControl
            label="Trigger"
            value={d.kind}
            onChange={(v) => changeTrigger({ kind: v })}
            options={[
              { value: 'event', label: 'When something happens' },
              { value: 'change', label: 'When data changes' },
              { value: 'schedule', label: 'At a time around a booking' },
            ]}
          />
          {d.kind === 'event' ? (
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-700">Event</p>
              <EventPicker events={options.events} value={d.event} onChange={(event) => changeTrigger({ event })} />
              {fieldError('trigger') && <p className="text-sm text-red-600">{fieldError('trigger')}</p>}
            </div>
          ) : d.kind === 'change' ? (
            <div className="space-y-1.5">
              <ChangePicker options={options} value={d.change} onChange={(change) => changeTrigger({ change })} />
              {fieldError('trigger') && <p className="text-sm text-red-600">{fieldError('trigger')}</p>}
            </div>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <FormField label="How long" className="w-28">
                {(f) => <Input {...f} type="number" min={0} value={String(d.amount)} onChange={(e) => set('amount', Number(e.target.value))} />}
              </FormField>
              <div className="w-32">
                <Select aria-label="Unit" value={d.unit} onChange={(e) => set('unit', e.target.value as Unit)} options={UNITS.map((u) => ({ value: u.value, label: u.label }))} />
              </div>
              <div className="w-32">
                <Select aria-label="Before or after" value={d.before ? 'before' : 'after'} onChange={(e) => set('before', e.target.value === 'before')}
                  options={[{ value: 'before', label: 'before' }, { value: 'after', label: 'after' }]} />
              </div>
              <div className="min-w-[200px] flex-1">
                <Select aria-label="Booking time" value={d.anchor} onChange={(e) => set('anchor', e.target.value)} options={options.anchors.map((a) => ({ value: a.key, label: a.label }))} />
              </div>
              <p className="w-full text-xs text-slate-500">
                Checked every few minutes, for confirmed, completed and no-show bookings. If the server was down it is still sent up to {options.limits.lateMinutes / 60} hours late, never later.
              </p>
            </div>
          )}
        </section>

        {direct ? (
          <section className="rounded-lg bg-violet-50 px-4 py-3 text-sm text-violet-950 ring-1 ring-violet-100">
            <p className="font-medium">Login OTP</p>
            <p>Sent at once to every customer who asks for a code, with the code as <code className="font-mono">code</code>. Use an <strong>Authentication</strong> template with a copy-code button in the CRM. Only one login OTP automation can be switched on; while it is on, website login sends codes on WhatsApp.</p>
          </section>
        ) : subject === 'broadcast' ? (
          <section className="rounded-lg bg-violet-50 px-4 py-3 text-sm text-violet-950 ring-1 ring-violet-100">
            <p className="font-medium">Broadcast template</p>
            <p>Never sent by itself: once it is switched on, staff can choose it under Broadcasts → New broadcast. It needs an approved Marketing template in the CRM.</p>
          </section>
        ) : (
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-semibold text-slate-800">Only when <span className="font-normal text-slate-500">(every condition must match)</span></h3>
            <ConditionsEditor fields={fields} options={options} value={d.conditions} onChange={(c) => set('conditions', c)} />
          </section>
        )}

        {subject === 'staff' && (
          <section className="rounded-lg bg-violet-50 px-4 py-3 text-sm text-violet-950 ring-1 ring-violet-100">
            <p className="font-medium">Staff notifications</p>
            <p>Sent to each staff member who gets the notification in their bell (their role, minus what they muted, never their own actions), on the number from the Staff screen. Leave “Only when” empty for every kind, or pick kinds of notification. Each person can switch WhatsApp off on their Notifications page.</p>
          </section>
        )}

        <section className="space-y-3 border-t border-slate-100 pt-5">
          {!direct && !NO_OPT_IN.includes(subject) && <Switch checked={d.requireOptIn} onChange={(v) => set('requireOptIn', v)} label="Only customers who agreed to WhatsApp updates" description="The tick box on the booking / enquiry form" />}
          <Switch checked={d.enabled} onChange={(v) => set('enabled', v)} label="Switched on" description="Choose and test its template in the CRM first; a message without a template is not sent" />
        </section>

        <section className="space-y-2 rounded-lg bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
          <p className="text-sm font-medium text-slate-800">Values sent with it ({SUBJECT_LABELS[subject].toLowerCase()})</p>
          <p className="text-xs text-slate-500">In Sculpx CRM → Lead Sources → Connected apps → WhatsApp messages, match the template’s {'{{1}}'}, {'{{2}}'} … to any of these.</p>
          <div className="flex flex-wrap gap-1.5">
            {variables.map((v) => (
              <span key={v.name} title={v.example ? `e.g. ${v.example}` : undefined} className="rounded-md bg-white px-2 py-0.5 font-mono text-xs text-violet-700 ring-1 ring-slate-200">
                {v.name}
              </span>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  )
}
