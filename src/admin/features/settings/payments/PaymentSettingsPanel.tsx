import { useEffect, useState } from 'react'
import { Check, ChevronDown, CreditCard, Landmark, Lock, Wallet } from 'lucide-react'
import { Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, ErrorState, LoadingBlock, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime } from '@/admin/lib/utils/date'
import { cn } from '@/admin/lib/utils/cn'
import { usePaymentSettings, useUpdatePaymentSettings } from './api'
import { CashfreeKeysCard, CashfreeSetupCard } from './CashfreeCard'
import { RazorpayKeysCard, RazorpayWebhookCard } from './RazorpayCards'
import type { GatewayMode, PaymentProvider, PaymentSettings } from './types'

const PROVIDERS: { value: PaymentProvider; label: string; description: string }[] = [
  { value: 'cashfree', label: 'Cashfree', description: 'Customers pay by UPI, card, net banking or wallet. Test with Sandbox keys.' },
  { value: 'razorpay', label: 'Razorpay', description: 'Kept for later.' },
]

const LABELS: Record<PaymentProvider, string> = { cashfree: 'Cashfree', razorpay: 'Razorpay' }

/** The gateway's key mode (test / live), or null while its keys are missing. */
const modeOf = (s: PaymentSettings, p: PaymentProvider): GatewayMode | null => s[p].mode

/** Which gateway takes website payments. */
function ProviderCard({ s, canEdit }: { s: PaymentSettings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdatePaymentSettings()
  const [choice, setChoice] = useState<PaymentProvider>(s.provider)
  const [confirmLive, setConfirmLive] = useState(false)
  useEffect(() => setChoice(s.provider), [s.provider])

  const disabledReason = (p: PaymentProvider) =>
    p === 'cashfree' && !s.cashfree.ready ? 'Save the App ID and Secret Key below first'
      : p === 'razorpay' && !s.razorpay.ready ? 'Save the Razorpay keys first'
        : ''

  const save = () =>
    update.mutate({ provider: choice }, {
      onSuccess: () => { toast.success(`Website payments now go through ${LABELS[choice]}`); setConfirmLive(false) },
      onError: (err) => { toast.error('Could not change it', errorMessage(err)); setConfirmLive(false) },
    })

  const goingLive = modeOf(s, choice) === 'live'

  return (
    <Card>
      <CardHeader icon={<Wallet />} title="Payment provider" description="Takes the advance (or full amount) when a customer books on the website. Until the chosen gateway's keys are saved, the website asks customers to call or WhatsApp." />
      <CardBody className="space-y-6">
        <div role="radiogroup" aria-label="Payment provider" className="grid gap-3 sm:grid-cols-2">
          {PROVIDERS.map((p) => {
            const reason = disabledReason(p.value)
            const active = choice === p.value
            const mode = modeOf(s, p.value)
            const Icon = p.value === 'cashfree' ? Landmark : CreditCard
            return (
              <label key={p.value} className={cn(
                'group relative flex flex-col gap-4 rounded-3xl p-6 text-sm transition',
                reason ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                active ? 'bg-violet-50 shadow-[0_12px_32px_-18px_rgba(124,58,237,0.5)] ring-2 ring-violet-500 dark:bg-violet-500/15' : 'bg-zinc-50 hover:bg-zinc-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]',
              )}>
                <input type="radio" name="provider" className="peer sr-only" value={p.value} checked={active}
                  disabled={!canEdit || Boolean(reason)} onChange={() => setChoice(p.value)} />
                <span className="flex items-start justify-between">
                  <span className={cn('flex h-12 w-12 items-center justify-center rounded-2xl', active ? 'bg-violet-600 text-white' : 'bg-white text-violet-600 dark:bg-white/10')}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className={cn('flex h-6 w-6 items-center justify-center rounded-full transition', active ? 'bg-violet-600 text-white' : 'bg-white ring-1 ring-zinc-300 dark:bg-transparent dark:ring-white/20')}>
                    {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                </span>
                <span>
                  <span className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-800 dark:text-white">
                    {p.label}
                    {s.provider === p.value && <Badge tone="success" dot>In use</Badge>}
                    {mode && <Badge tone={mode === 'live' ? 'danger' : 'warning'}>{mode === 'live' ? 'Live' : 'Test'}</Badge>}
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-slate-500">{reason || p.description}</span>
                </span>
              </label>
            )
          })}
        </div>
        {canEdit && (
          <div className="flex justify-end">
            <Button disabled={choice === s.provider} loading={update.isPending} onClick={() => (goingLive ? setConfirmLive(true) : save())}>
              Save provider
            </Button>
          </div>
        )}
      </CardBody>
      <ConfirmDialog
        open={confirmLive}
        onOpenChange={setConfirmLive}
        title="Take real payments?"
        description={`With live ${LABELS[choice]} keys, customers are charged for real from now on.`}
        confirmLabel={`Switch to ${LABELS[choice]}`}
        loading={update.isPending}
        onConfirm={save}
      />
    </Card>
  )
}

/** Razorpay's cards, folded away while it is not the provider in use. */
function RazorpaySection({ s, canEdit }: { s: PaymentSettings; canEdit: boolean }) {
  const [open, setOpen] = useState(s.provider === 'razorpay')
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="focus-ring flex w-full items-center justify-between rounded-2xl bg-white px-5 py-4 text-left text-sm shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
        <span>
          <span className="font-medium text-slate-900">Razorpay</span>
          <span className="ml-2 text-slate-500">{s.provider === 'razorpay' ? 'in use' : 'kept for later'}</span>
        </span>
        <ChevronDown className={cn('h-4 w-4 text-slate-500 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <>
          <RazorpayKeysCard s={s} canEdit={canEdit} />
          <RazorpayWebhookCard s={s} />
        </>
      )}
    </div>
  )
}

/** Admin → Settings → Payments. "View settings" reads it; "Payment gateway" changes it. */
export function PaymentSettingsPanel({ canEdit }: { canEdit: boolean }) {
  const query = usePaymentSettings()
  if (query.isLoading) return <LoadingBlock />
  if (query.error || !query.data) return <ErrorState error={query.error} retry={() => query.refetch()} />
  const s = query.data
  return (
    <div className="space-y-6">
      {!canEdit && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <Lock className="h-4 w-4 shrink-0" /> Your role can view payment settings but not change them.
        </div>
      )}
      <ProviderCard s={s} canEdit={canEdit} />
      <CashfreeKeysCard s={s} canEdit={canEdit} />
      <CashfreeSetupCard s={s} />
      <RazorpaySection s={s} canEdit={canEdit} />
      {s.updatedAt && (
        <p className="text-xs text-slate-500">Last changed {formatDateTime(s.updatedAt)}{s.updatedBy ? ` by ${s.updatedBy.name}` : ''}. Changes appear in Change history.</p>
      )}
    </div>
  )
}
