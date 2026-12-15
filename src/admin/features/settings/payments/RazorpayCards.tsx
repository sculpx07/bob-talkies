import { useEffect, useState } from 'react'
import { CARD_FIELDS } from '@/admin/components/ui/FormSection'
import { KeyRound, ListChecks, Lock, PlugZap, Sparkles } from 'lucide-react'
import { Badge, Button, ConfirmDialog, FormField, Input, useToast } from '@/admin/components/ui'
import { ApiError, errorMessage } from '@/admin/lib/api/errors'
import { useTestPaymentConnection, useUpdatePaymentSettings } from './api'
import { CopyField, LastCheckLine, NoSecretsWarning, secretHint, SplitCard, Step } from './shared'
import type { PaymentSettings } from './types'

/*
 * Razorpay: not in use (payments go through Cashfree), kept working so it can be
 * switched back on later from Payment provider.
 */

const KEY_ID_RE = /^rzp_(test|live)_[A-Za-z0-9]{6,}$/

/** 32 random bytes as hex (64 characters), made in the browser with the Web Crypto API. */
function randomSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Razorpay keys. Secrets are write-only: the saved value is never shown, only its last 4 characters. */
export function RazorpayKeysCard({ s, canEdit }: { s: PaymentSettings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdatePaymentSettings()
  const test = useTestPaymentConnection()
  const rp = s.razorpay
  const [keyId, setKeyId] = useState(rp.keyId)
  const [keySecret, setKeySecret] = useState('')
  const [webhookSecret, setWebhookSecret] = useState('')
  /** a secret made by "Generate", shown once so it can be copied into Razorpay */
  const [generated, setGenerated] = useState('')

  const generateWebhookSecret = () => {
    const value = randomSecret()
    setWebhookSecret(value)
    setGenerated(value)
  }
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [removing, setRemoving] = useState<'webhookSecret' | null>(null)
  useEffect(() => setKeyId(rp.keyId), [rp.keyId])

  const dirty = keyId.trim() !== rp.keyId || keySecret.trim() !== '' || webhookSecret.trim() !== ''

  const save = () => {
    const next: Record<string, string> = {}
    if (keyId.trim() && !KEY_ID_RE.test(keyId.trim())) next.keyId = 'Starts with rzp_test_ or rzp_live_'
    if (keySecret.trim() && keySecret.trim().length < 8) next.keySecret = 'Looks too short'
    if (webhookSecret.trim() && webhookSecret.trim().length < 8) next.webhookSecret = 'Looks too short'
    setErrors(next)
    if (Object.keys(next).length) return
    update.mutate({
      razorpay: {
        ...(keyId.trim() !== rp.keyId && { keyId: keyId.trim() }),
        ...(keySecret.trim() && { keySecret: keySecret.trim() }),
        ...(webhookSecret.trim() && { webhookSecret: webhookSecret.trim() }),
      },
    }, {
      onSuccess: () => { toast.success('Razorpay keys saved'); setKeySecret(''); setWebhookSecret(''); setGenerated('') },
      onError: (err) => {
        if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
          setErrors(Object.fromEntries(Object.entries(err.fieldErrors).map(([k, v]) => [k.replace(/^razorpay\./, ''), v])))
        }
        toast.error('Could not save the keys', errorMessage(err))
      },
    })
  }

  const runTest = () =>
    test.mutate('razorpay', {
      onSuccess: (r) => (r.ok ? toast.success(r.message) : toast.error('Connection failed', r.message)),
      onError: (err) => toast.error('Could not test', errorMessage(err)),
    })

  const removeWebhookSecret = () =>
    update.mutate({ razorpay: { webhookSecret: null } }, {
      onSuccess: () => { toast.success('Webhook secret removed'); setRemoving(null) },
      onError: (err) => { toast.error('Could not remove it', errorMessage(err)); setRemoving(null) },
    })

  return (
    <SplitCard
      icon={<KeyRound />}
      title="Razorpay keys"
      description={<>From the Razorpay Dashboard → Account &amp; Settings → API Keys. Use <strong>test</strong> keys until you are ready to take real payments.</>}
      badge={rp.mode && <Badge tone={rp.mode === 'live' ? 'danger' : 'warning'}>{rp.mode === 'live' ? 'Live mode' : 'Test mode'}</Badge>}
      className={CARD_FIELDS}
    >
      <>
        {!s.canStoreSecrets && <NoSecretsWarning />}
        <fieldset disabled={!canEdit} className="space-y-4">
          <FormField label="Key ID" hint="Public; safe to share. e.g. rzp_test_AbC123…" error={errors.keyId}>
            {(f) => <Input {...f} value={keyId} onChange={(e) => setKeyId(e.target.value)} placeholder="rzp_test_…" autoComplete="off" spellCheck={false} />}
          </FormField>
          <FormField label="Key Secret" hint={secretHint(rp.keySecretSet, rp.keySecretHint)} error={errors.keySecret}>
            {(f) => <Input {...f} type="password" value={keySecret} onChange={(e) => setKeySecret(e.target.value)} placeholder={rp.keySecretSet ? '••••••••••••' : 'Paste the key secret'} autoComplete="new-password" leading={<Lock className="h-4 w-4" />} />}
          </FormField>
          <FormField label="Webhook Secret" hint={secretHint(rp.webhookSecretSet, rp.webhookSecretHint)} error={errors.webhookSecret}>
            {(f) => (
              <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                  <Input {...f} type="password" value={webhookSecret} onChange={(e) => { setWebhookSecret(e.target.value); setGenerated('') }}
                    placeholder={rp.webhookSecretSet ? '••••••••••••' : 'Generate one, or paste your own'} autoComplete="new-password" leading={<KeyRound className="h-4 w-4" />} />
                </div>
                <Button variant="secondary" leftIcon={<Sparkles className="h-4 w-4" />} onClick={generateWebhookSecret}>Generate</Button>
              </div>
            )}
          </FormField>
        </fieldset>

        {generated && (
          <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm">
            <p className="font-medium text-violet-900">New webhook secret: copy it into Razorpay now</p>
            <CopyField value={generated} label="webhook secret" />
            <ol className="list-decimal space-y-0.5 pl-5 text-xs text-violet-900/80">
              <li>Razorpay Dashboard → Account &amp; Settings → Webhooks: paste it as the webhook <strong>Secret</strong> (use the URL in the card below).</li>
              <li>Come back here and press <strong>Save keys</strong>. After that it is hidden; only its last 4 characters are shown.</li>
            </ol>
          </div>
        )}

        <LastCheckLine check={rp.lastCheck} />

        {canEdit && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {rp.webhookSecretSet && <Button variant="ghost" size="sm" onClick={() => setRemoving('webhookSecret')}>Remove webhook secret</Button>}
            <Button variant="secondary" leftIcon={<PlugZap className="h-4 w-4" />} disabled={!rp.ready || dirty} loading={test.isPending} onClick={runTest}
              title={dirty ? 'Save the keys first' : undefined}>
              Test connection
            </Button>
            <Button disabled={!dirty || !s.canStoreSecrets} loading={update.isPending} onClick={save}>Save keys</Button>
          </div>
        )}
      </>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Remove the webhook secret?"
        description="Razorpay webhooks will be refused until a new secret is saved. Payments still confirm through the checkout."
        confirmLabel="Remove"
        tone="danger"
        loading={update.isPending}
        onConfirm={removeWebhookSecret}
      />
    </SplitCard>
  )
}

/** Where Razorpay should send payment events. */
export function RazorpayWebhookCard({ s }: { s: PaymentSettings }) {
  return (
    <SplitCard icon={<ListChecks />} title="Razorpay webhook" description="Confirms a booking even if the customer closes the page right after paying.">
      <ol>
        <Step n={1} title={<strong>Add the webhook</strong>}>
          <p>Razorpay Dashboard → Account &amp; Settings → Webhooks → <strong>Add new webhook</strong>, with this URL:</p>
          <CopyField value={s.razorpay.webhookUrl} label="webhook URL" />
        </Step>
        <Step n={2} title={<strong>Set the secret</strong>}>
          <p>Press <strong>Generate</strong> next to Webhook Secret above, copy it here, then <strong>Save keys</strong>. Both must be exactly the same.</p>
        </Step>
        <Step n={3} title={<strong>Turn on the events</strong>}>
          <p><code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-white/10">payment.captured</code> <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-white/10">order.paid</code> <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-white/10">payment.failed</code></p>
          <p className="text-xs text-slate-500">Razorpay must be able to reach this address, so it only works once the server is online (not on localhost).</p>
        </Step>
      </ol>
    </SplitCard>
  )
}
