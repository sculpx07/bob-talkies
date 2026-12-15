import { useEffect, useState } from 'react'
import { CARD_FIELDS } from '@/admin/components/ui/FormSection'
import { KeyRound, ListChecks, Lock, PlugZap } from 'lucide-react'
import { Badge, Button, FormField, Input, SegmentedControl, useToast } from '@/admin/components/ui'
import { ApiError, errorMessage } from '@/admin/lib/api/errors'
import { useTestPaymentConnection, useUpdatePaymentSettings } from './api'
import { CopyField, LastCheckLine, NoSecretsWarning, secretHint, SplitCard, Step } from './shared'
import type { CashfreeEnvironment, PaymentSettings } from './types'

const APP_ID_RE = /^[A-Za-z0-9_.-]{6,80}$/

const ENVIRONMENTS: { value: CashfreeEnvironment; label: string }[] = [
  { value: 'sandbox', label: 'Sandbox (test)' },
  { value: 'production', label: 'Production (real money)' },
]

/**
 * Cashfree keys (the gateway in use). The Secret Key is write-only: the saved value is never
 * shown, only its last 4 characters. It also signs Cashfree's webhooks.
 */
export function CashfreeKeysCard({ s, canEdit }: { s: PaymentSettings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdatePaymentSettings()
  const test = useTestPaymentConnection()
  const cf = s.cashfree
  const [environment, setEnvironment] = useState<CashfreeEnvironment>(cf.environment)
  const [appId, setAppId] = useState(cf.appId)
  const [secretKey, setSecretKey] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => { setAppId(cf.appId); setEnvironment(cf.environment) }, [cf.appId, cf.environment])

  const dirty = environment !== cf.environment || appId.trim() !== cf.appId || secretKey.trim() !== ''

  const save = () => {
    const next: Record<string, string> = {}
    if (appId.trim() && !APP_ID_RE.test(appId.trim())) next.appId = 'Paste the App ID exactly as Cashfree shows it'
    if (secretKey.trim() && secretKey.trim().length < 8) next.secretKey = 'Looks too short'
    setErrors(next)
    if (Object.keys(next).length) return
    update.mutate({
      cashfree: {
        ...(environment !== cf.environment && { environment }),
        ...(appId.trim() !== cf.appId && { appId: appId.trim() }),
        ...(secretKey.trim() && { secretKey: secretKey.trim() }),
      },
    }, {
      onSuccess: () => { toast.success('Cashfree keys saved'); setSecretKey('') },
      onError: (err) => {
        if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
          setErrors(Object.fromEntries(Object.entries(err.fieldErrors).map(([k, v]) => [k.replace(/^cashfree\./, ''), v])))
        }
        toast.error('Could not save the keys', errorMessage(err))
      },
    })
  }

  const runTest = () =>
    test.mutate('cashfree', {
      onSuccess: (r) => (r.ok ? toast.success(r.message) : toast.error('Connection failed', r.message)),
      onError: (err) => toast.error('Could not test', errorMessage(err)),
    })

  return (
    <SplitCard
      icon={<KeyRound />}
      title="Cashfree keys"
      description={<>From the Cashfree Merchant Dashboard → Developers → API Keys. Use <strong>Sandbox</strong> keys until you are ready to take real payments; sandbox and production keys are different.</>}
      badge={cf.mode && <Badge tone={cf.mode === 'live' ? 'danger' : 'warning'}>{cf.mode === 'live' ? 'Production' : 'Sandbox'}</Badge>}
      className={CARD_FIELDS}
    >
      <>
        {!s.canStoreSecrets && <NoSecretsWarning />}
        <fieldset disabled={!canEdit} className="space-y-4">
          <FormField label="Environment" hint="Must match the keys below.">
            {() => <div><SegmentedControl label="Cashfree environment" value={environment} onChange={setEnvironment} options={ENVIRONMENTS} /></div>}
          </FormField>
          <FormField label="App ID" hint="Also called Client ID. Public; safe to share." error={errors.appId}>
            {(f) => <Input {...f} value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="TEST1234…" autoComplete="off" spellCheck={false} />}
          </FormField>
          <FormField label="Secret Key" hint={secretHint(cf.secretKeySet, cf.secretKeyHint)} error={errors.secretKey}>
            {(f) => <Input {...f} type="password" value={secretKey} onChange={(e) => setSecretKey(e.target.value)} placeholder={cf.secretKeySet ? '••••••••••••' : 'Paste the secret key'} autoComplete="new-password" leading={<Lock className="h-4 w-4" />} />}
          </FormField>
        </fieldset>

        <LastCheckLine check={cf.lastCheck} />

        {canEdit && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" leftIcon={<PlugZap className="h-4 w-4" />} disabled={!cf.ready || dirty} loading={test.isPending} onClick={runTest}
              title={dirty ? 'Save the keys first' : undefined}>
              Test connection
            </Button>
            <Button disabled={!dirty || !s.canStoreSecrets} loading={update.isPending} onClick={save}>Save keys</Button>
          </div>
        )}
      </>
    </SplitCard>
  )
}

/** What to set up in the Cashfree dashboard: webhook, and the website's domain. */
export function CashfreeSetupCard({ s }: { s: PaymentSettings }) {
  return (
    <SplitCard icon={<ListChecks />} title="Cashfree setup" description="Two things to do once in the Cashfree dashboard.">
      <ol>
        <Step n={1} title={<strong>Add the webhook endpoint</strong>}>
          <p>Cashfree Dashboard → Developers → Webhooks → <strong>Add webhook endpoint</strong>, for Payment Gateway. It confirms a booking even if the customer closes the page right after paying.</p>
          <CopyField value={s.cashfree.webhookUrl} label="webhook URL" />
        </Step>
        <Step n={2} title={<strong>Choose the events</strong>}>
          <p><strong>Payment success</strong>, <strong>Payment failed</strong>, <strong>Payment user dropped</strong> and <strong>Refund status</strong>. No separate secret: Cashfree signs webhooks with the Secret Key saved above.</p>
          <p className="text-xs text-slate-500">Cashfree only calls https addresses, so webhooks work once the server is online (not on localhost). Payments are still confirmed when the customer returns to the website.</p>
        </Step>
        <Step n={3} title={<strong>Whitelist the website domain</strong>}>
          <p>For production, add the website's domain in Cashfree (Developers → Whitelisting) so the checkout opens on it. Customers come back to:</p>
          <CopyField value={s.cashfree.returnUrl} label="return URL" />
        </Step>
      </ol>
    </SplitCard>
  )
}
