import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Link2, Send } from 'lucide-react'
import { Badge, Button, Card, CardBody, CardHeader, FormField, Input, Switch, useToast } from '@/admin/components/ui'
import { useSendTestNotification, useUpdateNotificationSettings } from './api'
import { CRM_TEMPLATES_PATH, saveProblems } from './labels'
import type { NotificationSettings, NotificationSettingsPatch, NotifyChannel } from './types'

/** Only the fields whose value differs from the saved one. */
function changed<T extends Record<string, unknown>>(saved: Record<string, unknown>, draft: T): Partial<T> {
  return Object.fromEntries(Object.entries(draft).filter(([k, v]) => saved[k] !== v)) as Partial<T>
}

/** Card frame shared by the three providers: status badge, save, test send. */
function ProviderCard({
  channel, title, description, ready, canEdit, dirty, saving, onSave, testPlaceholder, children,
}: {
  channel: NotifyChannel
  title: string
  description: ReactNode
  ready: boolean
  canEdit: boolean
  dirty: boolean
  saving: boolean
  onSave: () => void
  testPlaceholder: string
  children: ReactNode
}) {
  const toast = useToast()
  const test = useSendTestNotification()
  const [to, setTo] = useState('')
  return (
    <Card>
      <CardHeader title={title} description={description} actions={ready ? <Badge tone="success" dot>Set up</Badge> : <Badge tone="neutral" dot>Not set up</Badge>} />
      <CardBody className="space-y-4">
        <fieldset disabled={!canEdit} className="grid gap-4 lg:grid-cols-2">{children}</fieldset>
        <div className="flex flex-wrap items-end gap-2 border-t border-slate-100 pt-4">
          {canEdit && <Button onClick={onSave} loading={saving} disabled={!dirty}>Save</Button>}
          <div className="ml-auto flex items-end gap-2">
            <div className="w-56">
              <Input aria-label={`Send a test ${channel} to`} value={to} onChange={(e) => setTo(e.target.value)} placeholder={testPlaceholder} disabled={!ready || dirty} />
            </div>
            <Button
              variant="secondary"
              leftIcon={<Send className="h-4 w-4" />}
              disabled={!ready || dirty || !to.trim()}
              loading={test.isPending}
              onClick={() => test.mutate({ channel, to: to.trim() }, {
                onSuccess: (r) => (r.ok ? toast.success('Test sent', r.message) : toast.error('Not sent', r.message)),
                onError: (err) => toast.error('Test failed', saveProblems(err)),
              })}
            >
              Send test
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

function useSave(label: string, onDone: () => void) {
  const toast = useToast()
  const update = useUpdateNotificationSettings()
  const save = (patch: NotificationSettingsPatch) =>
    update.mutate(patch, {
      onSuccess: () => { onDone(); toast.success(`${label} saved`) },
      onError: (err) => toast.error('Could not save', saveProblems(err)),
    })
  return { save, saving: update.isPending }
}

const secretHint = (has: boolean, hint: string) => (has ? `Saved (${hint}). Leave empty to keep it.` : undefined)

export function EmailProviderCard({ s, canEdit }: { s: NotificationSettings; canEdit: boolean }) {
  const saved = s.email
  const fromSaved = () => ({ host: saved.host, port: saved.port, secure: saved.secure, user: saved.user, fromName: saved.fromName, fromEmail: saved.fromEmail })
  const [draft, setDraft] = useState(fromSaved)
  const [password, setPassword] = useState('')
  useEffect(() => setDraft(fromSaved()), [saved]) // eslint-disable-line react-hooks/exhaustive-deps
  const diff = changed(saved, draft)
  const dirty = Object.keys(diff).length > 0 || password !== ''
  const { save, saving } = useSave('Email settings', () => setPassword(''))
  const set = <K extends keyof typeof draft>(k: K, v: (typeof draft)[K]) => setDraft((d) => ({ ...d, [k]: v }))

  return (
    <ProviderCard
      channel="email"
      title="Email (SMTP)"
      description="Any email service that offers SMTP: Google Workspace, Zoho Mail, Amazon SES, Brevo …"
      ready={saved.ready}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      onSave={() => save({ email: { ...diff, ...(password && { password }) } })}
      testPlaceholder="you@example.com"
    >
      <FormField label="SMTP server" hint="e.g. smtp.gmail.com, smtp.zoho.in">
        {(f) => <Input {...f} value={draft.host} onChange={(e) => set('host', e.target.value.trim())} spellCheck={false} />}
      </FormField>
      <div className="grid grid-cols-[8rem_1fr] items-end gap-3">
        <FormField label="Port" hint="587 or 465">
          {(f) => <Input {...f} type="number" value={draft.port} onChange={(e) => set('port', Number(e.target.value))} />}
        </FormField>
        <Switch id="smtpSecure" checked={draft.secure} onChange={(v) => set('secure', v)} disabled={!canEdit} label="SSL from the start" description="On for port 465" />
      </div>
      <FormField label="Username" hint="Usually the full email address">
        {(f) => <Input {...f} value={draft.user} onChange={(e) => set('user', e.target.value)} autoComplete="off" spellCheck={false} />}
      </FormField>
      <FormField label="Password" hint={secretHint(saved.hasPassword, saved.passwordHint) ?? 'For Gmail / Google Workspace use an app password'}>
        {(f) => <Input {...f} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={saved.hasPassword ? saved.passwordHint : ''} disabled={!canEdit || !s.canStoreSecrets} />}
      </FormField>
      <FormField label="From name">
        {(f) => <Input {...f} value={draft.fromName} onChange={(e) => set('fromName', e.target.value)} />}
      </FormField>
      <FormField label="From address" hint="Must be allowed to send through this server">
        {(f) => <Input {...f} type="email" value={draft.fromEmail} onChange={(e) => set('fromEmail', e.target.value.trim())} placeholder="bookings@bobtalkies.com" />}
      </FormField>
    </ProviderCard>
  )
}

/**
 * WhatsApp is sent by Sculpx CRM from its connected number (login OTPs too). Here: whether the
 * CRM is connected, and the opt-in rule. Templates are chosen in the CRM.
 */
export function WhatsappProviderCard({ s, canEdit }: { s: NotificationSettings; canEdit: boolean }) {
  const saved = s.whatsapp
  const [requireOptIn, setRequireOptIn] = useState(saved.requireOptIn)
  useEffect(() => setRequireOptIn(saved.requireOptIn), [saved.requireOptIn])
  const { save, saving } = useSave('WhatsApp settings', () => {})

  return (
    <ProviderCard
      channel="whatsapp"
      title="WhatsApp (through Sculpx CRM)"
      description={<>Sent by Sculpx CRM from the WhatsApp number connected there, with the template chosen for each message in <strong>{CRM_TEMPLATES_PATH}</strong>. The test sends the booking confirmation. Step-by-step: <Link to="?tab=automations" className="font-medium text-violet-700 hover:underline">WhatsApp setup guide</Link>.</>}
      ready={saved.ready}
      canEdit={canEdit}
      dirty={requireOptIn !== saved.requireOptIn}
      saving={saving}
      onSave={() => save({ whatsapp: { requireOptIn } })}
      testPlaceholder="Mobile, e.g. 9876543210"
    >
      <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600 ring-1 ring-slate-200">
        <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <p>
          {saved.ready ? 'Connected: WhatsApp messages go out through the CRM.' : 'Not connected yet: add the CRM Events URL and secret first.'}{' '}
          <Link to="?tab=crm" className="font-medium text-indigo-600 hover:underline">Settings → CRM</Link>
        </p>
      </div>
      <div className="self-end">
        <Switch id="waOptIn" checked={requireOptIn} onChange={setRequireOptIn} disabled={!canEdit} label="Only customers who agreed to WhatsApp updates" description="WhatsApp requires the customer’s permission (the tick box on the booking form). Login OTPs are always sent." />
      </div>
    </ProviderCard>
  )
}

export function SmsProviderCard({ s, canEdit }: { s: NotificationSettings; canEdit: boolean }) {
  const saved = s.sms
  const [draft, setDraft] = useState({ authId: saved.authId, senderId: saved.senderId, dltEntityId: saved.dltEntityId })
  const [authToken, setAuthToken] = useState('')
  useEffect(() => setDraft({ authId: saved.authId, senderId: saved.senderId, dltEntityId: saved.dltEntityId }), [saved])
  const diff = changed(saved, draft)
  const dirty = Object.keys(diff).length > 0 || authToken !== ''
  const { save, saving } = useSave('SMS settings', () => setAuthToken(''))
  const set = (k: keyof typeof draft) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [k]: e.target.value.trim() }))

  return (
    <ProviderCard
      channel="sms"
      title="SMS (Plivo)"
      description={<>In India every SMS needs a DLT-registered sender id and a registered template whose text matches the message exactly.</>}
      ready={saved.ready}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      onSave={() => save({ sms: { ...diff, ...(authToken && { authToken }) } })}
      testPlaceholder="Mobile, e.g. 9876543210"
    >
      <FormField label="Auth ID" hint="Plivo console → Overview">
        {(f) => <Input {...f} value={draft.authId} onChange={set('authId')} spellCheck={false} />}
      </FormField>
      <FormField label="Auth Token" hint={secretHint(saved.hasAuthToken, saved.authTokenHint)}>
        {(f) => <Input {...f} type="password" autoComplete="new-password" value={authToken} onChange={(e) => setAuthToken(e.target.value)} placeholder={saved.hasAuthToken ? saved.authTokenHint : ''} disabled={!canEdit || !s.canStoreSecrets} />}
      </FormField>
      <FormField label="Sender id" hint="DLT-approved header, e.g. BOBTKS">
        {(f) => <Input {...f} value={draft.senderId} onChange={set('senderId')} maxLength={15} />}
      </FormField>
      <FormField label="DLT entity id" hint="Principal entity id from your DLT registration">
        {(f) => <Input {...f} inputMode="numeric" value={draft.dltEntityId} onChange={set('dltEntityId')} />}
      </FormField>
    </ProviderCard>
  )
}

/** Shown when the server cannot keep secrets yet. */
export function SecretsWarning() {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> SETTINGS_ENCRYPTION_KEY is not set on the server, so passwords and tokens cannot be saved yet.
    </p>
  )
}

