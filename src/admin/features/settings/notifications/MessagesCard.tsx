import { Link } from 'react-router-dom'
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { Bell, Mail, MessageSquare, Smartphone } from 'lucide-react'
import { SplitCard } from '../payments/shared'
import { CARD_FIELDS } from '@/admin/components/ui/FormSection'
import { Button, FormField, Input, SegmentedControl, Switch, TagInput, Textarea, useToast } from '@/admin/components/ui'
import { useUpdateNotificationSettings } from './api'
import { CHANNEL_LABELS, EVENT_LABELS, saveProblems } from './labels'
import type { CustomerEvent, MessageSet, NotificationSettings } from './types'

const EVENTS: CustomerEvent[] = ['booking_confirmed', 'payment_received', 'reminder', 'booking_cancelled']

const WHEN: Record<CustomerEvent, string> = {
  booking_confirmed: 'When a booking is confirmed (online payment, or confirmed by staff).',
  payment_received: 'When a later payment is recorded on a confirmed booking, e.g. the balance.',
  reminder: 'Before the slot starts. Not sent for bookings made inside that window: they just got their confirmation.',
  booking_cancelled: 'When a confirmed booking is cancelled.',
}

const TOKEN_RE = /\{\{\s*([a-zA-Z]+)\s*\}\}/g
const fill = (text: string, values: Record<string, string>) => text.replace(TOKEN_RE, (whole, key: string) => values[key] ?? whole)

type Field = HTMLInputElement | HTMLTextAreaElement

/** A text area that grows with its text, so it never shows a scrollbar. */
function AutoTextarea(props: ComponentProps<typeof Textarea>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [props.value])
  return <Textarea {...props} ref={ref} className={`resize-none overflow-hidden ${props.className ?? ''}`} />
}

/** Placeholder buttons; a click types the placeholder into the field that was last in focus. */
function PlaceholderChips({ names, onPick }: { names: string[]; onPick: (token: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {names.map((n) => (
        <button
          key={n}
          type="button"
          onMouseDown={(e) => e.preventDefault()} // keep the cursor in the field
          onClick={() => onPick(`{{${n}}}`)}
          className="rounded-full bg-white px-3 py-1 font-mono text-xs text-violet-700 shadow-sm hover:bg-violet-100 dark:bg-white/10 dark:text-violet-200"
        >
          {`{{${n}}}`}
        </button>
      ))}
    </div>
  )
}

function Preview({ title, children }: { title: string; children: string }) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(20,19,24,0.05),0_12px_28px_-18px_rgba(79,70,229,0.35)] dark:bg-[#12172a] dark:shadow-none">
      <p className="mb-2 text-xs font-medium text-violet-600 dark:text-violet-300">{title}</p>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200">{children}</p>
    </div>
  )
}

const SectionTitle = ({ icon: Icon, label, ready }: { icon: typeof Mail; label: string; ready: boolean }) => (
  <p className="flex items-center gap-3 text-base font-semibold text-slate-800 dark:text-white">
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm dark:bg-white/10"><Icon className="h-4 w-4" /></span> {label}
    {!ready && <span className="text-xs font-normal text-amber-700">· set it up above to switch it on</span>}
  </p>
)

/** Customer message templates, one event at a time. */
export function MessagesCard({ s, canEdit }: { s: NotificationSettings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdateNotificationSettings()
  const [event, setEvent] = useState<CustomerEvent>('booking_confirmed')
  const [draft, setDraft] = useState<MessageSet>(s.messages[event])
  const [reminderHours, setReminderHours] = useState(s.reminderHours)
  const lastField = useRef<{ el: Field; apply: (v: string) => void } | null>(null)

  useEffect(() => setDraft(s.messages[event]), [s.messages, event])
  useEffect(() => setReminderHours(s.reminderHours), [s.reminderHours])

  const names = Object.keys(s.placeholders)
  const dirty = JSON.stringify(draft) !== JSON.stringify(s.messages[event]) || (event === 'reminder' && reminderHours !== s.reminderHours)

  const patch = <C extends keyof MessageSet>(channel: C, fields: Partial<MessageSet[C]>) =>
    setDraft((d) => ({ ...d, [channel]: { ...d[channel], ...fields } }))

  /** remembers the field and how to change its value, for the placeholder chips */
  const track = (apply: (v: string) => void) => ({ onFocus: (e: { currentTarget: Field }) => { lastField.current = { el: e.currentTarget, apply } } })

  const insert = (token: string) => {
    const f = lastField.current
    if (!f) { toast.info('Click into a text box first'); return }
    const { el } = f
    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? el.value.length
    f.apply(el.value.slice(0, start) + token + el.value.slice(end))
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + token.length, start + token.length) })
  }

  const save = () =>
    update.mutate({ messages: { [event]: draft }, ...(event === 'reminder' && { reminderHours }) }, {
      onSuccess: () => toast.success(`${EVENT_LABELS[event]} messages saved`),
      onError: (err) => toast.error('Could not save', saveProblems(err)),
    })

  const ex = s.placeholders
  const { email, sms } = draft

  return (
    <SplitCard icon={<MessageSquare />} title="Customer messages" description="What customers get, and when. Placeholders are filled in from the booking." layout="top" className={CARD_FIELDS}>
      <>
        <SegmentedControl
          label="Message"
          value={event}
          onChange={(v) => {
            if (dirty && !window.confirm('Discard the unsaved changes to this message?')) return
            setEvent(v)
          }}
          options={EVENTS.map((e) => ({ value: e, label: EVENT_LABELS[e] }))}
        />
        <p className="text-[13px] text-slate-500">{WHEN[event]}</p>

        <fieldset disabled={!canEdit} className="space-y-6">
          {event === 'reminder' && (
            <FormField label="Send the reminder" hint="1 to 72 hours before the slot starts">
              {(f) => <div className="w-48"><Input {...f} type="number" min={1} max={72} trailing="hours before" value={reminderHours} onChange={(e) => setReminderHours(Number(e.target.value))} /></div>}
            </FormField>
          )}

          <div className="rounded-2xl bg-violet-50/70 p-4 dark:bg-violet-500/10">
            <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">Insert a placeholder:</p>
            <PlaceholderChips names={names} onPick={insert} />
          </div>

          {/* Email */}
          <section className="space-y-4 rounded-3xl bg-zinc-50 p-5 dark:bg-white/[0.04] sm:p-6 [&_.field]:!bg-white dark:[&_.field]:!bg-[#181e34]">
            <SectionTitle icon={Mail} label="Email" ready={s.email.ready} />
            <Switch id={`${event}-email`} checked={email.enabled} onChange={(v) => patch('email', { enabled: v })} disabled={!canEdit || (!s.email.ready && !email.enabled)} label="Send this email" description="Only to customers who gave an email address" />
            <FormField label="Subject">
              {(f) => <Input {...f} value={email.subject} maxLength={200} onChange={(e) => patch('email', { subject: e.target.value })} {...track((v) => patch('email', { subject: v }))} />}
            </FormField>
            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="Message">
                {(f) => <AutoTextarea {...f} rows={12} value={email.body} maxLength={5000} onChange={(e) => patch('email', { body: e.target.value })} {...track((v) => patch('email', { body: v }))} />}
              </FormField>
              <Preview title={`Preview · ${fill(email.subject, ex)}`}>{fill(email.body, ex)}</Preview>
            </div>
          </section>

          {/* SMS */}
          <section className="space-y-4 rounded-3xl bg-zinc-50 p-5 dark:bg-white/[0.04] sm:p-6 [&_.field]:!bg-white dark:[&_.field]:!bg-[#181e34]">
            <SectionTitle icon={Smartphone} label={CHANNEL_LABELS.sms} ready={s.sms.ready} />
            <Switch id={`${event}-sms`} checked={sms.enabled} onChange={(v) => patch('sms', { enabled: v })} disabled={!canEdit || (!s.sms.ready && !sms.enabled)} label="Send this SMS" />
            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="Text" hint={`${fill(sms.text, ex).length} characters with example values (160 per SMS part). Must match the DLT template exactly.`}>
                {(f) => <AutoTextarea {...f} rows={4} value={sms.text} maxLength={1000} onChange={(e) => patch('sms', { text: e.target.value })} {...track((v) => patch('sms', { text: v }))} />}
              </FormField>
              <Preview title="Preview">{fill(sms.text, ex)}</Preview>
            </div>
            <FormField label="DLT template id" hint="Registered for this text">
              {(f) => <div className="max-w-xs"><Input {...f} inputMode="numeric" value={sms.dltTemplateId} onChange={(e) => patch('sms', { dltTemplateId: e.target.value.trim() })} /></div>}
            </FormField>
          </section>

          {/* WhatsApp */}
          <section className="rounded-3xl bg-zinc-50 p-5 dark:bg-white/[0.04] sm:p-6">
            <SectionTitle icon={MessageSquare} label="WhatsApp" ready />
            <p className="mt-3 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
              WhatsApp messages are set up as <Link to="?tab=automations" className="font-medium text-violet-700 hover:underline">WhatsApp automations</Link>: add one for this event (e.g. “When: Booking confirmed”) and choose its template in the CRM.
            </p>
          </section>
        </fieldset>

        {canEdit && (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={!dirty} onClick={() => { setDraft(s.messages[event]); setReminderHours(s.reminderHours) }}>Discard changes</Button>
            <Button onClick={save} loading={update.isPending} disabled={!dirty}>Save {EVENT_LABELS[event].toLowerCase()} messages</Button>
          </div>
        )}
      </>
    </SplitCard>
  )
}

/** New-booking email to staff. */
export function StaffAlertCard({ s, canEdit }: { s: NotificationSettings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdateNotificationSettings()
  const [draft, setDraft] = useState(s.staffAlert)
  useEffect(() => setDraft(s.staffAlert), [s.staffAlert])
  const dirty = JSON.stringify(draft) !== JSON.stringify(s.staffAlert)
  const ex = s.placeholders

  return (
    <SplitCard icon={<Bell />} title="Staff alert" description="An email to the team for every confirmed booking." layout="top" className={CARD_FIELDS}>
      <>
        <fieldset disabled={!canEdit} className="space-y-4">
          <Switch id="staffAlert" checked={draft.enabled} onChange={(v) => setDraft((d) => ({ ...d, enabled: v }))} disabled={!canEdit || (!s.email.ready && !draft.enabled)} label="Email the team about new bookings" description={s.email.ready ? undefined : 'Set up email above first'} />
          <FormField label="Send to" hint="Up to 5 addresses">
            {(f) => <TagInput id={f.id} value={draft.emails} onChange={(emails) => setDraft((d) => ({ ...d, emails }))} normalize={(t) => t.trim().toLowerCase()} max={5} placeholder="manager@bobtalkies.com" />}
          </FormField>
          <FormField label="Subject">
            {(f) => <Input {...f} value={draft.subject} maxLength={200} onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))} />}
          </FormField>
          <div className="grid gap-4 lg:grid-cols-2">
            <FormField label="Message">
              {(f) => <AutoTextarea {...f} rows={7} value={draft.body} maxLength={5000} onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))} />}
            </FormField>
            <Preview title={`Preview · ${fill(draft.subject, ex)}`}>{fill(draft.body, ex)}</Preview>
          </div>
        </fieldset>
        {canEdit && (
          <div className="flex justify-end">
            <Button
              disabled={!dirty}
              loading={update.isPending}
              onClick={() => update.mutate({ staffAlert: draft }, {
                onSuccess: () => toast.success('Staff alert saved'),
                onError: (err) => toast.error('Could not save', saveProblems(err)),
              })}
            >
              Save staff alert
            </Button>
          </div>
        )}
      </>
    </SplitCard>
  )
}
