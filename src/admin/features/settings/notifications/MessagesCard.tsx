import { useEffect, useRef, useState } from 'react'
import { Mail, MessageSquare, Smartphone } from 'lucide-react'
import { Button, Card, CardBody, CardHeader, FormField, Input, SegmentedControl, Switch, TagInput, Textarea, useToast } from '@/admin/components/ui'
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
          className="rounded-md bg-violet-50 px-2 py-0.5 font-mono text-xs text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100"
        >
          {`{{${n}}}`}
        </button>
      ))}
    </div>
  )
}

function Preview({ title, children }: { title: string; children: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
      <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">{title}</p>
      <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{children}</p>
    </div>
  )
}

const SectionTitle = ({ icon: Icon, label, ready }: { icon: typeof Mail; label: string; ready: boolean }) => (
  <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
    <Icon className="h-4 w-4 text-slate-400" /> {label}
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
  const { email, sms, whatsapp } = draft

  return (
    <Card>
      <CardHeader title="Customer messages" description="What customers get, and when. Placeholders are filled in from the booking." />
      <CardBody className="space-y-5">
        <SegmentedControl
          label="Message"
          value={event}
          onChange={(v) => {
            if (dirty && !window.confirm('Discard the unsaved changes to this message?')) return
            setEvent(v)
          }}
          options={EVENTS.map((e) => ({ value: e, label: EVENT_LABELS[e] }))}
        />
        <p className="text-sm text-slate-600">{WHEN[event]}</p>

        <fieldset disabled={!canEdit} className="space-y-6">
          {event === 'reminder' && (
            <FormField label="Send the reminder" hint="1 to 72 hours before the slot starts">
              {(f) => <div className="w-48"><Input {...f} type="number" min={1} max={72} trailing="hours before" value={reminderHours} onChange={(e) => setReminderHours(Number(e.target.value))} /></div>}
            </FormField>
          )}

          <div className="rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
            <p className="mb-1.5 text-xs text-slate-500">Insert a placeholder:</p>
            <PlaceholderChips names={names} onPick={insert} />
          </div>

          {/* Email */}
          <section className="space-y-3">
            <SectionTitle icon={Mail} label="Email" ready={s.email.ready} />
            <Switch id={`${event}-email`} checked={email.enabled} onChange={(v) => patch('email', { enabled: v })} disabled={!canEdit || (!s.email.ready && !email.enabled)} label="Send this email" description="Only to customers who gave an email address" />
            <FormField label="Subject">
              {(f) => <Input {...f} value={email.subject} maxLength={200} onChange={(e) => patch('email', { subject: e.target.value })} {...track((v) => patch('email', { subject: v }))} />}
            </FormField>
            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="Message">
                {(f) => <Textarea {...f} rows={12} value={email.body} maxLength={5000} onChange={(e) => patch('email', { body: e.target.value })} {...track((v) => patch('email', { body: v }))} />}
              </FormField>
              <Preview title={`Preview · ${fill(email.subject, ex)}`}>{fill(email.body, ex)}</Preview>
            </div>
          </section>

          {/* SMS */}
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <SectionTitle icon={Smartphone} label={CHANNEL_LABELS.sms} ready={s.sms.ready} />
            <Switch id={`${event}-sms`} checked={sms.enabled} onChange={(v) => patch('sms', { enabled: v })} disabled={!canEdit || (!s.sms.ready && !sms.enabled)} label="Send this SMS" />
            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="Text" hint={`${fill(sms.text, ex).length} characters with example values (160 per SMS part). Must match the DLT template exactly.`}>
                {(f) => <Textarea {...f} rows={4} value={sms.text} maxLength={1000} onChange={(e) => patch('sms', { text: e.target.value })} {...track((v) => patch('sms', { text: v }))} />}
              </FormField>
              <Preview title="Preview">{fill(sms.text, ex)}</Preview>
            </div>
            <FormField label="DLT template id" hint="Registered for this text">
              {(f) => <div className="max-w-xs"><Input {...f} inputMode="numeric" value={sms.dltTemplateId} onChange={(e) => patch('sms', { dltTemplateId: e.target.value.trim() })} /></div>}
            </FormField>
          </section>

          {/* WhatsApp */}
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <SectionTitle icon={MessageSquare} label={CHANNEL_LABELS.whatsapp} ready={s.whatsapp.ready} />
            <Switch id={`${event}-wa`} checked={whatsapp.enabled} onChange={(v) => patch('whatsapp', { enabled: v })} disabled={!canEdit || (!s.whatsapp.ready && !whatsapp.enabled)} label="Send this WhatsApp message" />
            <p className="text-xs text-slate-500">
              The wording lives in the template you create and get approved in WhatsApp Manager. Enter its name here, and which values fill its {'{{1}}'}, {'{{2}}'} … in order.
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="Template name" hint="Exactly as in WhatsApp Manager, e.g. booking_confirmed">
                {(f) => <Input {...f} value={whatsapp.templateName} onChange={(e) => patch('whatsapp', { templateName: e.target.value.trim() })} spellCheck={false} />}
              </FormField>
              <FormField label="Template language" hint="e.g. en, en_US, hi">
                {(f) => <Input {...f} value={whatsapp.languageCode} onChange={(e) => patch('whatsapp', { languageCode: e.target.value.trim() })} />}
              </FormField>
            </div>
            <FormField label="Template values, in order" hint={whatsapp.params.length ? whatsapp.params.map((p, i) => `{{${i + 1}}} = ${ex[p] ?? p}`).join(' · ') : 'The template has no values'}>
              {(f) => (
                <TagInput
                  id={f.id}
                  value={whatsapp.params}
                  onChange={(params) => patch('whatsapp', { params: params.filter((p) => names.includes(p)) })}
                  suggestions={names}
                  max={10}
                  placeholder="Pick from the list"
                />
              )}
            </FormField>
          </section>
        </fieldset>

        {canEdit && (
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="secondary" disabled={!dirty} onClick={() => { setDraft(s.messages[event]); setReminderHours(s.reminderHours) }}>Discard changes</Button>
            <Button onClick={save} loading={update.isPending} disabled={!dirty}>Save {EVENT_LABELS[event].toLowerCase()} messages</Button>
          </div>
        )}
      </CardBody>
    </Card>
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
    <Card>
      <CardHeader title="Staff alert" description="An email to the team for every confirmed booking." />
      <CardBody className="space-y-4">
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
              {(f) => <Textarea {...f} rows={7} value={draft.body} maxLength={5000} onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))} />}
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
      </CardBody>
    </Card>
  )
}
