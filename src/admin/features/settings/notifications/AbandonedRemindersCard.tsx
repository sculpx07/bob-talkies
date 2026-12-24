import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button, Card, CardBody, CardHeader, FormField, Input, Switch, Textarea, useToast } from '@/admin/components/ui'
import { useUpdateNotificationSettings } from './api'
import { saveProblems } from './labels'
import type { NotificationSettings } from './types'

const MAX_STEPS = 3
const fill = (text: string, values: Record<string, string>) => text.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (whole, key: string) => values[key] ?? whole)

/** Reminders for website bookings left unfinished: on/off, when they go out and the email. */
export function AbandonedRemindersCard({ s, canEdit }: { s: NotificationSettings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdateNotificationSettings()
  const toDraft = () => ({ ...s.abandoned, hours: s.abandoned.delayMinutes.map((m) => String(Number((m / 60).toFixed(2)))) })
  const [draft, setDraft] = useState(toDraft)
  useEffect(() => setDraft(toDraft()), [s.abandoned]) // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft())
  const ex = s.abandonedPlaceholders
  const email = draft.email
  const setEmail = (fields: Partial<typeof email>) => setDraft((d) => ({ ...d, email: { ...d.email, ...fields } }))
  const setHour = (i: number, v: string) => setDraft((d) => ({ ...d, hours: d.hours.map((h, j) => (j === i ? v : h)) }))

  const save = () =>
    update.mutate(
      { abandoned: { enabled: draft.enabled, delayMinutes: draft.hours.map((h) => Math.round(Number(h) * 60)), email: draft.email } },
      {
        onSuccess: () => toast.success('Unfinished booking reminders saved'),
        onError: (err) => toast.error('Could not save', saveProblems(err)),
      },
    )

  return (
    <Card>
      <CardHeader title="Unfinished booking reminders" description="For visitors who entered a mobile number but did not finish booking. Stops once they book or cancel." />
      <CardBody className="space-y-5">
        <fieldset disabled={!canEdit} className="space-y-5">
          <Switch id="abandoned-on" checked={draft.enabled} onChange={(v) => setDraft((d) => ({ ...d, enabled: v }))} disabled={!canEdit} label="Send reminders" description="Turns both WhatsApp and email reminders on or off" />

          <div className="space-y-3">
            {draft.hours.map((hours, i) => (
              <div key={i} className="flex items-end gap-2">
                <FormField label={`Reminder ${i + 1}`}>
                  {(f) => <div className="w-56"><Input {...f} type="number" min={0.25} max={168} step={0.25} trailing="hours after" value={hours} onChange={(e) => setHour(i, e.target.value)} /></div>}
                </FormField>
                {canEdit && draft.hours.length > 1 && (
                  <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDraft((d) => ({ ...d, hours: d.hours.filter((_, j) => j !== i) }))}>
                    Remove
                  </Button>
                )}
              </div>
            ))}
            {canEdit && draft.hours.length < MAX_STEPS && (
              <Button size="sm" variant="secondary" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setDraft((d) => ({ ...d, hours: [...d.hours, String(Math.min(168, Number(d.hours[d.hours.length - 1] ?? 1) * 2))] }))}>
                Add a reminder
              </Button>
            )}
          </div>

          <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600 ring-1 ring-slate-200">
            For WhatsApp, add a <Link to="?tab=automations" className="font-medium text-violet-700 hover:underline">WhatsApp automation</Link> with “When: Booking left unfinished”, switch it on and choose its template in the CRM.
          </p>

          <section className="space-y-3 border-t border-slate-100 pt-5">
            <Switch id="abandoned-email" checked={email.enabled} onChange={(v) => setEmail({ enabled: v })} disabled={!canEdit || (!s.email.ready && !email.enabled)} label="Also send an email" description={s.email.ready ? 'Only to visitors who entered an email address' : 'Set up email above first'} />
            <FormField label="Subject">
              {(f) => <Input {...f} value={email.subject} maxLength={200} onChange={(e) => setEmail({ subject: e.target.value })} />}
            </FormField>
            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="Message" hint={`Placeholders: ${Object.keys(ex).map((k) => `{{${k}}}`).join(' ')}`}>
                {(f) => <Textarea {...f} rows={11} value={email.body} maxLength={5000} onChange={(e) => setEmail({ body: e.target.value })} />}
              </FormField>
              <div className="rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Preview · {fill(email.subject, ex)}</p>
                <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{fill(email.body, ex)}</p>
              </div>
            </div>
          </section>
        </fieldset>

        {canEdit && (
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="secondary" disabled={!dirty} onClick={() => setDraft(toDraft())}>Discard changes</Button>
            <Button onClick={save} loading={update.isPending} disabled={!dirty}>Save reminders</Button>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
