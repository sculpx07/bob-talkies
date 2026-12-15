import { countsKids } from '@/lib/guestCount'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, CalendarClock, CalendarDays, CheckCircle2, Clock, ExternalLink, FileText, Gift, IndianRupee, MessageCircle, MoreHorizontal, Pencil, Phone, Mail, RotateCcw, CreditCard, History, PartyPopper, Receipt, UserRound, Wallet, Package as PackageIcon, Sparkles, Timer, Trash2, UserX, Users, XCircle, Clapperboard,
} from 'lucide-react'
import { useBookingRefunds } from '@/admin/features/payments/api'
import { RefundModal } from '@/admin/features/payments/components/RefundModal'
import { REFUND_METHOD_SHORT, REFUND_STATUS_BADGE, providerName } from '@/admin/features/payments/constants'
import {
  AttributionCard, Badge, Button, ConfirmDialog, ErrorState, IconButton, LoadingBlock, Menu, SoftCard, SoftHeader, SoftLabel, SOFT_TONES, type SoftTone, StatusBadge, useToast, type MenuItem,
} from '@/admin/components/ui'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { BookingMessagesCard } from '@/admin/features/settings/notifications/NotificationLog'
import { occasionLabel } from '@/admin/constants/catalog'
import { useDisclosure, useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate, formatDateTime, formatTime } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'
import { useBooking, usePaymentAttempts, useRemovePayment } from '../api'
import {
  BOOKING_STATUS_BADGE, EDITABLE_STATUSES, MANUAL_PAYMENT_METHODS, PAYABLE_STATUSES, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_BADGE, SOURCE_LABELS, canMoveTo,
} from '../constants'
import type { BookingDetail, BookingPayment, PaymentAttempt } from '../types'
import { advanceRuleText, formatCountdown, hoursUntilSlot, useNow, whatsappLink } from '../utils'
import {
  CancelBookingModal, CloseBookingModal, ConfirmBookingModal, EditDetailsModal, RecordPaymentModal, RescheduleModal,
} from '../components/BookingModals'
import { ExtrasModal } from '../components/ExtrasModal'

// same call shape as the old Card / CardHeader / CardBody, on the plain modern card
const Card = SoftCard
const CardBody = ({ className, children }: { className?: string; children: React.ReactNode }) => <div className={className}>{children}</div>
const ICONS: Record<string, { icon: React.ReactNode; tone: SoftTone }> = {
  Booking: { icon: <CalendarDays />, tone: 'violet' },
  Bill: { icon: <Receipt />, tone: 'sky' },
  Payments: { icon: <Wallet />, tone: 'emerald' },
  'Online payment attempts': { icon: <CreditCard />, tone: 'fuchsia' },
  Customer: { icon: <UserRound />, tone: 'amber' },
  History: { icon: <History />, tone: 'rose' },
}
const CardHeader = ({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) => (
  <SoftHeader icon={ICONS[title]?.icon} tone={ICONS[title]?.tone} title={title} description={description} actions={actions} />
)

const Row = ({ label, icon, tone = 'violet', children }: { label: string; icon?: React.ReactNode; tone?: SoftTone; children: React.ReactNode }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 px-4 py-3.5 text-sm dark:bg-[#181e34]">
    {icon && <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px]', SOFT_TONES[tone])}>{icon}</span>}
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-semibold text-[#0f172b] dark:text-white">{children}</dd>
    </div>
  </div>
)

const Money = ({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'warn' }) => (
  <div className="px-1">
    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
    <p className={cn('mt-1 font-display text-2xl font-bold tabular-nums text-[#0f172b] dark:text-white', tone === 'good' && 'text-emerald-600 dark:text-emerald-400', tone === 'warn' && 'text-amber-600 dark:text-amber-400')}>{value}</p>
  </div>
)

function BillCard({ b }: { b: BookingDetail }) {
  return (
    <Card>
      <CardHeader title="Bill" description={`Priced when booked · GST ${b.pricing.gstPercent}%${b.pricing.pricesIncludeGst ? ' included' : ''}`} />
      <CardBody>
        <ul className="space-y-3 border-y-2 border-dashed border-zinc-200 py-5 font-mono text-[13px] dark:border-white/10">
          {b.pricing.lineItems.map((l, i) => (
            <li key={i} className="flex items-baseline justify-between gap-4">
              <span className={cn('text-slate-600 dark:text-slate-300', l.paise < 0 && 'text-emerald-600 dark:text-emerald-400')}>{l.label}</span>
              <span className={cn('font-medium tabular-nums text-[#0f172b] dark:text-white', l.paise < 0 && 'text-emerald-600 dark:text-emerald-400', l.included && 'text-slate-400 dark:text-slate-500')}>
                {l.type === 'package_addon' ? 'Included' : <>{l.paise < 0 ? `−${formatPaise(-l.paise)}` : formatPaise(l.paise)}{l.included ? ' (incl.)' : ''}</>}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Advance {formatPaise(b.pricing.advancePaise)} · {advanceRuleText(b.pricing)}</p>
          </div>
          <span className="font-display text-3xl font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(b.totalPaise)}</span>
        </div>
        {b.rewards && (b.rewards.pointsRedeemed > 0 || b.rewards.earnedAt) && (
          <div className="mt-3 space-y-1 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            {b.rewards.pointsRedeemed > 0 && (
              <p>
                BOB Points used: <strong>{b.rewards.pointsRedeemed.toLocaleString('en-IN')} pts</strong> (−{formatPaise(b.rewards.pointsRedeemed * b.rewards.pointValuePaise)})
                {b.rewards.returnedAt && <> · given back {formatDateTime(b.rewards.returnedAt)}</>}
              </p>
            )}
            {b.rewards.earnedAt && (
              <p>
                Earned on completion: <strong>{(b.rewards.pointsEarned + (b.rewards.regularBonusPoints ?? 0)).toLocaleString('en-IN')} pts</strong>
                {b.rewards.regularBonusPoints ? ` (incl. ${b.rewards.regularBonusPoints} regular bonus)` : ''}
              </p>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

function PaymentsCard({ b, onRecord, onRemove, canRemove, onRefund }: { b: BookingDetail; onRecord?: () => void; onRemove: (p: BookingPayment) => void; canRemove: boolean; onRefund?: () => void }) {
  const refunds = useBookingRefunds(b.id)
  const list = refunds.data?.refunds ?? []
  const canStillRefund = (refunds.data?.payments ?? []).some((p) => p.refundablePaise > 0)
  return (
    <Card>
      <CardHeader
        title="Payments"
        description={<><StatusBadge status={b.paymentStatus} map={PAYMENT_STATUS_BADGE} /> <span className="ml-1">{formatPaise(b.amountPaidPaise)} paid · {formatPaise(b.balanceDuePaise)} due{b.refundedPaise ? ` · ${formatPaise(b.refundedPaise)} refunded` : ''}</span></>}
        actions={
          <div className="flex gap-2">
            {onRefund && canStillRefund && <Button size="sm" variant="secondary" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={onRefund}>Refund</Button>}
            {onRecord && b.balanceDuePaise > 0 && <Button size="sm" leftIcon={<IndianRupee className="h-4 w-4" />} onClick={onRecord}>Record payment</Button>}
          </div>
        }
      />
      <CardBody>
        {b.payments.length ? (
          <ul className="space-y-2 text-sm">
            {b.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300"><IndianRupee className="h-[18px] w-[18px]" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[#0f172b] dark:text-white">{formatPaise(p.amountPaise)} · {PAYMENT_METHOD_LABELS[p.method]}</p>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(p.receivedAt)}{p.recordedBy ? ` · by ${p.recordedBy.name}` : ''}{p.reference ? ` · ref ${p.reference}` : ''}{p.note ? ` · ${p.note}` : ''}
                  </p>
                </div>
                {canRemove && (MANUAL_PAYMENT_METHODS as readonly string[]).includes(p.method) && !list.some((r) => r.source.paymentId === p.id && r.status !== 'failed') && (
                  <IconButton size="sm" label="Remove payment" onClick={() => onRemove(p)}><Trash2 className="h-4 w-4" /></IconButton>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="rounded-2xl bg-zinc-50 px-4 py-6 text-center text-sm text-slate-500 dark:bg-[#181e34]">No payments yet.</p>}
        {list.length > 0 && (
          <div className="mt-5">
            <SoftLabel>Refunds</SoftLabel>
            <ul className="space-y-2 text-sm">
              {list.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
                  <div>
                    <p className="font-medium text-[#0f172b] dark:text-white">−{formatPaise(r.amountPaise)} · {REFUND_METHOD_SHORT[r.method]}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(r.createdAt)}{r.createdBy ? ` · by ${r.createdBy.name}` : ''} · {r.reason}{r.reference ? ` · ref ${r.reference}` : ''}</p>
                  </div>
                  <StatusBadge status={r.status} map={REFUND_STATUS_BADGE} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  )
}

const ATTEMPT_BADGE = {
  created: { label: 'Open', tone: 'neutral' },
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
} as const

const VIA_LABEL: Record<PaymentAttempt['confirmedVia'], string> = {
  '': '', test_screen: 'test screen', checkout: 'checkout', webhook: 'webhook',
}

/** Online payment attempts (website bookings): what the gateway did, and any refund owed. */
function OnlinePaymentsCard({ attempts }: { attempts: PaymentAttempt[] }) {
  const refunds = attempts.filter((a) => a.refundNeeded)
  return (
    <Card>
      <CardHeader title="Online payment attempts" description="Payments started on the website, newest first." />
      <CardBody className="space-y-3">
        {refunds.length > 0 && (
          <p role="alert" className="flex gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span><strong>Refund needed:</strong> {refunds.map((a) => `${formatPaise(a.amountPaise)} (${a.gatewayPaymentId})`).join(', ')} was paid after the slot hold expired. Refund it from Payments → Refund queue.</span>
          </p>
        )}
        <ul className="space-y-2 text-sm">
          {attempts.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
              <div className="min-w-0">
                <p className="font-medium text-[#0f172b] dark:text-white">
                  {formatPaise(a.amountPaise)} · {a.payFull ? 'full amount' : 'advance'}
                  <span className="ml-2 text-xs font-normal text-slate-500">{providerName(a.provider)}{a.provider !== 'dev' && a.mode === 'test' ? ' (test)' : ''}</span>
                </p>
                <p className="truncate text-xs text-slate-500">
                  {formatDateTime(a.paidAt ?? a.failedAt ?? a.createdAt)} · order {a.orderId}
                  {a.gatewayPaymentId ? ` · payment ${a.gatewayPaymentId}` : ''}
                  {a.confirmedVia && a.status === 'paid' ? ` · confirmed by ${VIA_LABEL[a.confirmedVia]}` : ''}
                </p>
                {a.status === 'failed' && a.failureReason && <p className="text-xs text-red-600">{a.failureReason}</p>}
                {a.status === 'created' && a.lastFailure && <p className="text-xs text-amber-700">Last try failed: {a.lastFailure.description}</p>}
              </div>
              <div className="flex shrink-0 gap-1">
                {a.refundNeeded && <Badge tone="danger">Refund needed</Badge>}
                <Badge tone={ATTEMPT_BADGE[a.status].tone} dot>{ATTEMPT_BADGE[a.status].label}</Badge>
              </div>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  )
}

type EventKind = 'status' | 'move' | 'edit'
const EVENT_LOOK: Record<EventKind, { icon: React.ReactNode; tone: SoftTone }> = {
  status: { icon: <CheckCircle2 />, tone: 'violet' },
  move: { icon: <CalendarClock />, tone: 'sky' },
  edit: { icon: <Pencil />, tone: 'amber' },
}

function HistoryCard({ b }: { b: BookingDetail }) {
  const events: Array<{ at: string; text: string; note?: string; by?: string; kind: EventKind }> = [
    ...b.statusHistory.map((h) => ({ kind: 'status' as const, at: h.at, text: `${h.from ? `${BOOKING_STATUS_BADGE[h.from].label} → ` : ''}${BOOKING_STATUS_BADGE[h.to].label}`, note: h.note, by: h.by?.name })),
    ...b.reschedules.map((r) => ({ kind: 'move' as const, at: r.at, text: `Moved ${formatDate(r.fromDate)} ${formatTime(r.fromTime)} → ${formatDate(r.toDate)} ${formatTime(r.toTime)}`, note: r.reason, by: r.by?.name })),
    // guests / decoration / add-ons changes and what they did to the total
    ...(b.edits ?? []).map((e) => ({
      kind: 'edit' as const,
      at: e.at,
      text: `${e.by === 'customer' ? 'Changed by the customer' : 'Changed'}: ${formatPaise(e.fromTotalPaise)} → ${formatPaise(e.toTotalPaise)}`,
      note: e.summary,
      by: e.by === 'customer' ? 'Customer (website)' : e.user?.name,
    })),
  ].sort((a, c) => new Date(c.at).getTime() - new Date(a.at).getTime())
  return (
    <Card>
      <CardHeader title="History" description={`${events.length} update${events.length === 1 ? '' : 's'}, newest first`} />
      <CardBody>
        <ol className="space-y-2">
          {events.map((e, i) => {
            const look = EVENT_LOOK[e.kind]
            return (
              <li key={i} className="flex gap-3.5 rounded-2xl bg-zinc-50 p-3.5 dark:bg-[#181e34]">
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full [&>svg]:h-[17px] [&>svg]:w-[17px]', SOFT_TONES[look.tone])}>{look.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0f172b] dark:text-white">{e.text}</p>
                  {e.note && <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{e.note}</p>}
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{formatDateTime(e.at)}</span>
                    {e.by && <span className="rounded-full bg-white px-2 py-0.5 font-medium text-slate-500 dark:bg-white/[0.07] dark:text-slate-300">{e.by}</span>}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      </CardBody>
    </Card>
  )
}

export default function BookingDetailPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const { can } = useAuth()
  const now = useNow()
  const query = useBooking(id)
  const attempts = usePaymentAttempts(id)
  const removePayment = useRemovePayment()

  const confirm = useDisclosure()
  const cancel = useDisclosure()
  const complete = useDisclosure()
  const noShow = useDisclosure()
  const pay = useDisclosure()
  const edit = useDisclosure()
  const reschedule = useDisclosure()
  const extras = useDisclosure()
  const refundModal = useDisclosure()
  const confirmRemovePayment = useDisclosureWith<BookingPayment>()

  const b = query.data
  useEffect(() => {
    if (b) document.title = `${b.bookingNumber} · BOB Talkies Admin`
  }, [b?.bookingNumber]) // eslint-disable-line react-hooks/exhaustive-deps
  if (query.isLoading) return <LoadingBlock />
  if (query.error || !b) return <ErrorState error={query.error} retry={() => query.refetch()} title="Could not load this booking" />

  // what the role allows (the backend checks the same permissions)
  const mayEdit = can(PERMISSIONS.BOOKINGS_EDIT)
  const mayCancel = can(PERMISSIONS.BOOKINGS_CANCEL)
  const mayRecordPayment = can(PERMISSIONS.BOOKINGS_PAYMENTS)
  const editable = mayEdit && EDITABLE_STATUSES.includes(b.status)
  const slotStarted = hoursUntilSlot(b.date, b.slotStart, now) <= 0
  const holdLeft = b.holdExpiresAt ? formatCountdown(b.holdExpiresAt, now) : null

  const moreItems: MenuItem[] = [
    ...(editable ? [
      { label: 'Edit details', icon: <Pencil />, onSelect: edit.open },
      { label: 'Change guests & extras', icon: <Gift />, onSelect: extras.open },
      { label: 'Reschedule', icon: <CalendarClock />, onSelect: reschedule.open },
    ] : []),
    ...(mayEdit && canMoveTo(b.status, 'NO_SHOW') ? [{ label: 'Mark no-show', icon: <UserX />, onSelect: noShow.open, disabled: !slotStarted }] : []),
    ...(mayCancel && canMoveTo(b.status, 'CANCELLED') ? [{ label: 'Cancel booking', icon: <XCircle />, danger: true, onSelect: cancel.open }] : []),
  ]

  // confirmed bookings, and cancelled ones that were confirmed first (bob-admin INVOICE_STATUSES)
  const hasInvoice = Boolean(b.invoice?.number) || ['CONFIRMED', 'COMPLETED', 'NO_SHOW'].includes(b.status)

  return (
    <>
      {holdLeft && (
        <div className={cn('mb-6 flex items-center gap-3 rounded-2xl px-5 py-4 text-sm', holdLeft === 'expired' ? 'bg-zinc-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200')}>
          <Timer className="h-4 w-4" />
          {holdLeft === 'expired' ? 'The slot hold has expired; this booking will be marked failed.' : <>Slot held for <strong className="tabular-nums">{holdLeft}</strong> more. Confirm once the customer pays.</>}
        </div>
      )}
      {b.cancellation && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl bg-rose-50 px-5 py-4 text-sm text-rose-900 ring-1 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-400/20"><XCircle className="mt-0.5 h-5 w-5 shrink-0" /><div>
          Cancelled {formatDateTime(b.cancellation.at)}{b.cancellation.by ? ` by ${b.cancellation.by.name}` : ''}, {b.cancellation.hoursBeforeSlot} h before the slot: {b.cancellation.reason}.{' '}
          {b.amountPaidPaise > 0 && (
            <strong>
              {(b.refundedPaise ?? 0) >= b.amountPaidPaise
                ? `Refunded ${formatPaise(b.refundedPaise ?? 0)}.`
                : b.cancellation.refundEligible
                  ? `Refund due: ${formatPaise(b.amountPaidPaise - (b.refundedPaise ?? 0))}${b.refundedPaise ? ` (${formatPaise(b.refundedPaise)} already refunded)` : ''}.`
                  : `Not refundable under the policy${b.refundedPaise ? `; ${formatPaise(b.refundedPaise)} refunded anyway` : ''}.`}
            </strong>
          )}
        </div></div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
            <div className="p-6 pb-7">
              <div className="flex items-center justify-between gap-3">
                <Link to="/bookings?view=list" className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-zinc-200 dark:bg-white/[0.07] dark:text-slate-200 dark:hover:bg-white/[0.12]">
                  <ArrowLeft className="h-3.5 w-3.5" /> Bookings
                </Link>
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Booking pass</span>
              </div>
              <p className="mt-6 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Booking no.</p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#0f172b] dark:text-white">{b.bookingNumber}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={b.status} map={BOOKING_STATUS_BADGE} />
                <StatusBadge status={b.paymentStatus} map={PAYMENT_STATUS_BADGE} />
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{SOURCE_LABELS[b.source]} booking · created {formatDateTime(b.createdAt)}{b.createdBy ? ` by ${b.createdBy.name}` : ''}</p>

              <p className="mt-7 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Theatre</p>
              <p className="font-display text-2xl font-bold text-[#0f172b] dark:text-white">{b.theatre.name}</p>
              <dl className="mt-5 grid grid-cols-3 gap-4">
                {([['Date', formatDate(b.date)], ['Time', `${formatTime(b.slotStart)} – ${formatTime(b.slotEnd)}`], ['Guests', `${b.guests}${b.kids ? ` (incl. ${b.kids} ${b.kids === 1 ? 'kid' : 'kids'}${countsKids(b) ? ' under 5' : ''})` : ''}`]] as const).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{k}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#0f172b] dark:text-white">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div aria-hidden="true" className="relative">
              <span className="absolute left-0 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
              <span className="absolute right-0 top-1/2 h-7 w-7 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
              <div className="mx-7 border-t-2 border-dashed border-zinc-200 dark:border-white/10" />
            </div>

            <div className="p-6 pt-7">
              <div className="grid grid-cols-3 gap-4">
                <Money label="Total" value={formatPaise(b.totalPaise)} />
                <Money label="Paid" value={formatPaise(b.amountPaidPaise)} tone="good" />
                <Money label="Due" value={formatPaise(b.balanceDuePaise)} tone={b.balanceDuePaise > 0 ? 'warn' : undefined} />
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 [&_button]:h-10 [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-zinc-100 [&_button]:px-4 [&_button]:font-semibold [&_button]:text-slate-700 [&_button]:shadow-none [&_button:hover]:bg-zinc-200 dark:[&_button]:bg-white/[0.07] dark:[&_button]:text-slate-100 dark:[&_button:hover]:bg-white/[0.12]">
              {mayEdit && canMoveTo(b.status, 'CONFIRMED') && <Button className="!bg-indigo-600 !text-white hover:!bg-indigo-500" leftIcon={<CheckCircle2 className="h-4 w-4" />} onClick={confirm.open}>Confirm</Button>}
              {mayEdit && canMoveTo(b.status, 'COMPLETED') && (
                <Button variant="secondary" leftIcon={<CheckCircle2 className="h-4 w-4" />} onClick={complete.open} disabled={!slotStarted} title={slotStarted ? undefined : 'Available once the slot has started'}>
                  Mark completed
                </Button>
              )}
              {mayRecordPayment && PAYABLE_STATUSES.includes(b.status) && b.balanceDuePaise > 0 && <Button variant="secondary" leftIcon={<IndianRupee className="h-4 w-4" />} onClick={pay.open}>Record payment</Button>}
              {hasInvoice && (
                <Link to={`/bookings/${b.id}/invoice`} target="_blank" rel="noopener" tabIndex={-1}>
                  <Button variant="secondary" leftIcon={<FileText className="h-4 w-4" />}>Invoice{b.invoice?.number ? ` ${b.invoice.number}` : ''}</Button>
                </Link>
              )}
              {moreItems.length > 0 && <Menu trigger={<IconButton label="More actions" variant="secondary" className="!w-10 !px-0 shrink-0"><MoreHorizontal className="h-4 w-4" /></IconButton>} items={moreItems} />}
            </div>
            </div>
          </section>
          <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
            <div className="p-6 pb-6">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-zinc-100 font-display text-xl font-bold text-slate-700 dark:bg-white/[0.07] dark:text-white">
                  {b.customer.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'BT'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xl font-bold text-[#0f172b] dark:text-white">{b.customer.name}</p>
                  <span className={cn('mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold', b.consentWhatsapp ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-zinc-100 text-slate-500 dark:bg-white/[0.07] dark:text-slate-400')}>
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp {b.consentWhatsapp ? 'agreed' : 'not agreed'}
                  </span>
                </div>
                {editable && (
                  <button type="button" onClick={edit.open} aria-label="Edit details" className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-slate-600 hover:bg-zinc-200 dark:bg-white/[0.07] dark:text-slate-300 dark:hover:bg-white/[0.12]">
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
              </div>

              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-center gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', SOFT_TONES.sky)}><Phone className="h-4 w-4" /></span>
                  <span className="font-semibold text-[#0f172b] dark:text-white">{b.customer.mobile}</span>
                </li>
                {b.customer.email && (
                  <li className="flex items-center gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', SOFT_TONES.fuchsia)}><Mail className="h-4 w-4" /></span>
                    <span className="min-w-0 truncate font-semibold text-[#0f172b] dark:text-white">{b.customer.email}</span>
                  </li>
                )}
              </ul>

              <div className="pt-4">
              <div className="grid grid-cols-2 gap-2">
                <a href={`tel:+91${b.customer.mobile}`} className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sky-500 text-sm font-semibold text-white transition-colors hover:bg-sky-600"><Phone className="h-4 w-4" /> Call</a>
                <a href={whatsappLink(b.customer.mobile, `Hi ${b.customer.name}, about your BOB Talkies booking ${b.bookingNumber}`)} target="_blank" rel="noreferrer" className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-500 text-sm font-semibold text-white transition-colors hover:bg-emerald-600"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
              </div>
              {b.passToken && (
                <a href={`/pass/${b.passToken}`} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-between rounded-2xl bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 transition-colors hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-200">
                  Customer's entry pass <ExternalLink className="h-4 w-4" />
                </a>
              )}
              </div>
            </div>
          </section>
          <HistoryCard b={b} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Booking"
              actions={editable ? (
                <>
                  <Button size="sm" variant="secondary" leftIcon={<Gift className="h-4 w-4" />} onClick={extras.open}>Guests & extras</Button>
                  <Button size="sm" variant="secondary" leftIcon={<CalendarClock className="h-4 w-4" />} onClick={reschedule.open}>Reschedule</Button>
                </>
              ) : undefined}
            />
            <CardBody>
              <dl className="grid gap-3 sm:grid-cols-2">
                <Row label="Occasion" tone="fuchsia" icon={<PartyPopper />}>{b.occasion ? occasionLabel(b.occasion) : '—'}</Row>
                <Row label="Decoration" tone="amber" icon={<Sparkles />}>{b.package?.decorationIncluded ? 'Yes, included in the package' : b.decoration ? 'Yes' : 'No'}</Row>
                {b.package && (
                  <Row label="Package" tone="sky" icon={<PackageIcon />}>
                    <span title={b.package.inclusions.join('\n')}>{b.package.name}</span>
                    <span className="text-slate-500"> · {formatPaise(b.package.pricePaise)}, {b.package.includedGuests} guests included</span>
                    {(b.package.addons?.length ?? 0) > 0 && (
                      <span className="mt-0.5 block text-xs text-slate-500">
                        Add-ons included: {b.package.addons!.map((a) => (a.quantity > 1 ? `${a.quantity} × ${a.name}` : a.name)).join(', ')}
                      </span>
                    )}
                  </Row>
                )}
                {b.manualDiscount && (
                  <Row label="Instant discount">
                    −{formatPaise(b.manualDiscount.discountPaise)}{b.manualDiscount.type === 'percent' ? ` (${b.manualDiscount.value}%)` : ''}
                    <span className="text-slate-500"> · {b.manualDiscount.reason}{b.manualDiscount.by ? `, by ${b.manualDiscount.by.name}` : ''}</span>
                  </Row>
                )}
                {b.coupon && <Row label="Coupon"><Badge tone="brand">{b.coupon.code}</Badge> −{formatPaise(b.coupon.discountPaise)}{b.coupon.appliesTo === 'theatre' ? ' (theatre only)' : b.coupon.appliesTo === 'addons' ? ' (add-ons only)' : ''}</Row>}
              </dl>
              {(b.celebrationNames?.length ?? 0) > 0 && (
                <div className="mt-6">
                  <SoftLabel>Names for the celebration</SoftLabel>
                  <dl className="flex flex-wrap gap-2">
                    {b.celebrationNames!.map((n) => (
                      <div key={n.label} className="rounded-2xl bg-zinc-50 px-4 py-2 text-sm dark:bg-[#181e34]">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{n.label}</dt>
                        <dd className="font-semibold text-[#0f172b] dark:text-white">{n.name}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {b.addons.length > 0 && (
                <div className="mt-6">
                  <SoftLabel>Add-ons</SoftLabel>
                  <ul className="flex flex-wrap gap-2 text-sm">{b.addons.map((a, i) => <li key={i} className="rounded-full bg-zinc-100 px-3.5 py-1.5 font-medium text-slate-700 dark:bg-white/[0.07] dark:text-slate-200">{a.name}{a.quantity > 1 ? ` × ${a.quantity}` : ''}</li>)}</ul>
                </div>
              )}
              {(b.specialInstructions || b.cakeRequest || b.addonRequest || b.internalNotes) && (
                <div className="mt-6 space-y-2 text-sm">
                  {b.specialInstructions && <p><span className="text-slate-500">Instructions:</span> {b.specialInstructions}</p>}
                  {b.cakeRequest && <p><span className="text-slate-500">Cake request:</span> {b.cakeRequest}</p>}
                  {b.addonRequest && <p><span className="text-slate-500">Add-on request:</span> {b.addonRequest}</p>}
                  {b.internalNotes && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"><span className="font-medium">Staff note:</span> {b.internalNotes}</p>}
                </div>
              )}
            </CardBody>
          </Card>
          <BillCard b={b} />
          <PaymentsCard
            b={b}
            onRecord={mayRecordPayment && PAYABLE_STATUSES.includes(b.status) ? pay.open : undefined}
            canRemove={can(PERMISSIONS.BOOKINGS_REMOVE_PAYMENT)}
            onRemove={(p) => confirmRemovePayment.open(p)}
            onRefund={can(PERMISSIONS.PAYMENTS_REFUND) ? refundModal.open : undefined}
          />
          {attempts.data && attempts.data.length > 0 && <OnlinePaymentsCard attempts={attempts.data} />}
          <AttributionCard
            attribution={b.attribution}
            landing={b.landing}
            emptyText={b.source === 'website' ? undefined : 'Booked by staff: no website source. Link the enquiry to carry its source over.'}
          />
          <BookingMessagesCard bookingId={b.id} />
        </div>
      </div>

      <ConfirmBookingModal booking={b} open={confirm.isOpen} onOpenChange={confirm.setOpen} />
      <CancelBookingModal booking={b} open={cancel.isOpen} onOpenChange={cancel.setOpen} />
      <CloseBookingModal booking={b} open={complete.isOpen} onOpenChange={complete.setOpen} outcome="completed" />
      <CloseBookingModal booking={b} open={noShow.isOpen} onOpenChange={noShow.setOpen} outcome="no_show" />
      <RecordPaymentModal booking={b} open={pay.isOpen} onOpenChange={pay.setOpen} />
      <RefundModal open={refundModal.isOpen} onOpenChange={refundModal.setOpen} bookingId={b.id} bookingNumber={b.bookingNumber} defaultReason={b.status === 'CANCELLED' ? 'Booking cancelled' : ''} />
      <EditDetailsModal booking={b} open={edit.isOpen} onOpenChange={edit.setOpen} />
      <RescheduleModal booking={b} open={reschedule.isOpen} onOpenChange={reschedule.setOpen} />
      <ExtrasModal booking={b} open={extras.isOpen} onOpenChange={extras.setOpen} />
      <ConfirmDialog
        open={confirmRemovePayment.isOpen}
        onOpenChange={(o) => !o && confirmRemovePayment.close()}
        title="Remove this payment?"
        description="Only for a payment recorded by mistake. The amount becomes due again."
        confirmLabel="Remove payment"
        tone="danger"
        loading={removePayment.isPending}
        onConfirm={() => confirmRemovePayment.item && removePayment.mutate({ id: b.id, paymentId: confirmRemovePayment.item.id }, {
          onSuccess: () => { toast.success('Payment removed'); confirmRemovePayment.close() },
          onError: (err) => toast.error('Could not remove it', errorMessage(err)),
        })}
      />
    </>
  )
}
