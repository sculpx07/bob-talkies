import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, FormField, Input, LoadingBlock, Modal, SegmentedControl, Select, Textarea, useToast } from '@/admin/components/ui'
import { OCCASIONS } from '@/admin/constants/catalog'
import { TheatreSelect } from '@/admin/features/theatres/components/TheatreSelect'
import { ApiError, errorMessage } from '@/admin/lib/api/errors'
import { useAudiencePreview, useBroadcastOptions, useCreateBroadcast } from '../api'
import type { AudiencePreview, BroadcastChannel, BroadcastOptions } from '../types'

const DAY_OPTIONS = [1, 3, 7, 14, 30, 90, 180, 365].map((d) => ({ value: String(d), label: d === 1 ? 'Today' : `Last ${d} days` }))
const CHANNELS: { value: BroadcastChannel; label: string }[] = [{ value: 'whatsapp', label: 'WhatsApp' }, { value: 'email', label: 'Email' }]
const EMPTY = { name: '', channel: 'whatsapp' as BroadcastChannel, group: 'abandoned', days: '7', theatre: '', occasion: '', template: '', subject: '', body: '', when: 'now' as 'now' | 'later', at: '' }

const fill = (text: string, options: BroadcastOptions) =>
  text.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (whole, name: string) => options.variables.find((v) => v.name === name)?.example ?? whole)

/** How many people it goes to, and who is left out. */
function AudienceCount({ preview, error }: { preview?: AudiencePreview; error: unknown }) {
  if (error) return <p role="alert" className="text-sm text-red-600">{errorMessage(error)}</p>
  if (!preview) return <p className="text-sm text-slate-500">Counting…</p>
  const { left } = preview
  const out = [
    left.noContact && `${left.noContact} without a number or address`,
    left.repeated && `${left.repeated} repeated`,
    left.refused && `${left.refused} who said no`,
  ].filter(Boolean)
  return (
    <div className="rounded-2xl bg-violet-50 px-4 py-3 text-sm text-violet-950" aria-live="polite">
      <p><strong className="text-base tabular-nums">{preview.count.toLocaleString('en-IN')}</strong> {preview.count === 1 ? 'person' : 'people'} right now{preview.sample.length > 0 && `: ${preview.sample.join(', ')}${preview.count > preview.sample.length ? '…' : ''}`}</p>
      {out.length > 0 && <p className="mt-0.5 text-xs">Left out: {out.join(', ')}.</p>}
      {preview.tooMany && <p className="mt-0.5 text-xs font-medium">Only the first {preview.limit.toLocaleString('en-IN')} will get it.</p>}
    </div>
  )
}

export function NewBroadcastModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const toast = useToast()
  const navigate = useNavigate()
  const [f, setF] = useState(EMPTY)
  const [confirming, setConfirming] = useState(false)
  const set = (changes: Partial<typeof EMPTY>) => { setConfirming(false); setF((x) => ({ ...x, ...changes })) }

  const options = useBroadcastOptions(open)
  const audience = { group: f.group, days: Number(f.days), theatre: f.theatre || null, occasion: f.occasion }
  const preview = useAudiencePreview(f.channel, audience, open)
  const create = useCreateBroadcast()
  const errors = create.error instanceof ApiError ? create.error.fieldErrors : {}

  const o = options.data
  const ready = o && (f.channel === 'whatsapp' ? o.whatsappReady && o.templates.length > 0 : o.emailReady)
  const written = f.channel === 'whatsapp' ? f.template !== '' : f.subject.trim() !== '' && f.body.trim() !== ''
  const complete = ready && written && f.name.trim().length >= 2 && (f.when === 'now' || f.at !== '') && !preview.isPlaceholderData && (preview.data?.count ?? 0) > 0

  const close = (next: boolean) => {
    if (create.isPending) return
    if (!next) { setF(EMPTY); setConfirming(false); create.reset() }
    onOpenChange(next)
  }

  const send = () => create.mutate(
    {
      name: f.name.trim(),
      audience,
      ...(f.when === 'later' && { scheduledAt: new Date(f.at).toISOString() }),
      ...(f.channel === 'whatsapp' ? { channel: 'whatsapp' as const, template: f.template } : { channel: 'email' as const, subject: f.subject, body: f.body }),
    },
    {
      onSuccess: (b) => {
        toast.success(f.when === 'now' ? 'Broadcast started' : 'Broadcast scheduled')
        close(false)
        navigate(`/broadcasts/${b.id}`)
      },
      onError: (err) => { setConfirming(false); toast.error('Could not send', errorMessage(err)) },
    },
  )

  return (
    <Modal
      open={open}
      onOpenChange={close}
      size="lg"
      title="New broadcast"
      description="One message to a group of customers, now or at a chosen time."
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)} disabled={create.isPending}>Close</Button>
          {confirming
            ? <Button onClick={send} loading={create.isPending}>Yes, {f.when === 'now' ? 'send' : 'schedule'} to {preview.data?.count} {preview.data?.count === 1 ? 'person' : 'people'}</Button>
            : <Button onClick={() => setConfirming(true)} disabled={!complete}>{f.when === 'now' ? 'Send now' : 'Schedule'}</Button>}
        </>
      }
    >
      {options.error ? <p role="alert" className="text-sm text-red-600">{errorMessage(options.error)}</p> : !o ? <LoadingBlock /> : (
        <div className="space-y-5">
          <FormField label="Name" hint="Only staff see this">{(p) => <Input {...p} value={f.name} maxLength={100} placeholder="New Year offer to abandoned bookings" onChange={(e) => set({ name: e.target.value })} />}</FormField>
          <SegmentedControl label="Send by" value={f.channel} onChange={(channel) => set({ channel })} options={CHANNELS} />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Send to">{(p) => <Select {...p} value={f.group} onChange={(e) => set({ group: e.target.value })} options={o.audiences} />}</FormField>
            <FormField label="Period">{(p) => <Select {...p} value={f.days} onChange={(e) => set({ days: e.target.value })} options={DAY_OPTIONS} />}</FormField>
            <FormField label="Theatre">{() => <TheatreSelect value={f.theatre} onChange={(theatre) => set({ theatre })} allLabel="All theatres" />}</FormField>
            <FormField label="Occasion">{(p) => <Select {...p} value={f.occasion} onChange={(e) => set({ occasion: e.target.value })} options={[{ value: '', label: 'Any occasion' }, ...OCCASIONS.map((o) => ({ value: o.slug, label: o.label }))]} />}</FormField>
          </div>
          <AudienceCount preview={preview.data} error={preview.error} />

          {f.channel === 'whatsapp' ? (
            ready ? (
              <FormField label="Approved template" error={errors.template} hint={o.templates.find((t) => t.id === f.template)?.description || 'Its text is chosen in Sculpx CRM. WhatsApp only accepts approved templates.'}>
                {(p) => <Select {...p} value={f.template} onChange={(e) => set({ template: e.target.value })} placeholder="Choose a template" options={o.templates.map((t) => ({ value: t.id, label: t.label }))} />}
              </FormField>
            ) : (
              <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {o.whatsappReady ? 'No broadcast template yet. Add an automation with “When: Broadcast” in ' : 'WhatsApp is not connected yet. Connect Sculpx CRM in '}
                <Link className="font-medium underline" to={`/settings?tab=${o.whatsappReady ? 'automations' : 'crm'}`}>Settings</Link>.
              </p>
            )
          ) : ready ? (
            <>
              <FormField label="Subject" error={errors.subject}>{(p) => <Input {...p} value={f.subject} maxLength={200} onChange={(e) => set({ subject: e.target.value })} />}</FormField>
              <FormField label="Message" error={errors.body} hint={`Placeholders: ${o.variables.map((v) => `{{${v.name}}}`).join(' ')}. An unsubscribe link is added at the end.`}>
                {(p) => <Textarea {...p} rows={8} value={f.body} maxLength={5000} onChange={(e) => set({ body: e.target.value })} />}
              </FormField>
              {f.body.trim() && (
                <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
                  <p className="text-xs text-slate-500">Preview · {fill(f.subject, o)}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{fill(f.body, o)}</p>
                </div>
              )}
            </>
          ) : (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Email is not set up yet: add the mail server in <Link className="font-medium underline" to="/settings?tab=notifications">Settings → Notifications</Link>.</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="When">{(p) => <Select {...p} value={f.when} onChange={(e) => set({ when: e.target.value as 'now' | 'later' })} options={[{ value: 'now', label: 'Now' }, { value: 'later', label: 'At a chosen time' }]} />}</FormField>
            {f.when === 'later' && <FormField label="Date and time" error={errors.scheduledAt} hint="The group is worked out again at that moment">{(p) => <Input {...p} type="datetime-local" value={f.at} onChange={(e) => set({ at: e.target.value })} />}</FormField>}
          </div>
        </div>
      )}
    </Modal>
  )
}
