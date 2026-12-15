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
  AnimatedNumber, AttributionCard, Badge, Button, ConfirmDialog, ErrorState, IconButton, LoadingBlock, Menu, SoftCard, SoftHeader, SoftLabel, SOFT_TONES, type SoftTone, StatusBadge, useToast, type MenuItem,
} from '@/admin/components/ui'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { BookingTimeline } from '../components/BookingTimeline'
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

const Money = ({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'warn' }) => (
  <div className="px-1">
    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
    <p className={cn('mt-1 font-display text-2xl font-bold tabular-nums text-[#0f172b] dark:text-white', tone === 'good' && 'text-emerald-600 dark:text-emerald-400', tone === 'warn' && 'text-amber-600 dark:text-amber-400')}>{value}</p>
  </div>
)

const teeth = (points: string): React.CSSProperties => {
  const url = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='10'%3E%3Cpolygon points='${points}'/%3E%3C/svg%3E")`
  return { WebkitMaskImage: url, maskImage: url, WebkitMaskSize: '14px 100%', maskSize: '14px 100%', WebkitMaskRepeat: 'repeat-x', maskRepeat: 'repeat-x' }
}
const TEETH_UP = teeth('0,10 7,0 14,10')
const TEETH_DOWN = teeth('0,0 7,10 14,0')

/** the bill as a paper receipt: zig-zag edges, an itemised list, a big total and a barcode */
function BillCard({ b }: { b: BookingDetail }) {
  return (
    <div className="drop-shadow-[0_14px_24px_rgba(20,19,24,0.10)] dark:drop-shadow-none">
      <div style={TEETH_UP} className="h-2.5 bg-white dark:bg-[#12172a]" />
      <div className="bg-white px-6 pb-2 pt-4 dark:bg-[#12172a] sm:px-8">
        <div className="flex items-center justify-between gap-3 text-[11px] text-slate-400">
          <span>Booking: {b.bookingNumber}</span>
          <span>{formatDate(b.date)}</span>
        </div>
        <h2 className="mt-5 text-center font-display text-2xl font-bold tracking-tight text-[#0f172b] dark:text-white">Your bill</h2>
        <p className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">Priced when booked · GST {b.pricing.gstPercent}%{b.pricing.pricesIncludeGst ? ' included' : ''}</p>

        <p className="mt-7 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0f172b] dark:text-white">Payment summary</p>
        <div className="mt-4 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          <span>Items</span><span>Price</span>
        </div>
        <ul className="mt-3 space-y-2.5 text-sm">
          {b.pricing.lineItems.map((l, i) => (
            <li key={i} className="flex items-baseline justify-between gap-4">
              <span className={cn('text-slate-600 dark:text-slate-300', l.paise < 0 && 'text-emerald-600 dark:text-emerald-400')}>{l.label}</span>
              <span className={cn('font-medium tabular-nums text-[#0f172b] dark:text-white', l.paise < 0 && 'text-emerald-600 dark:text-emerald-400', l.included && 'text-slate-400 dark:text-slate-500')}>
                {l.type === 'package_addon' ? 'Included' : <>{l.paise < 0 ? `−${formatPaise(-l.paise)}` : formatPaise(l.paise)}{l.included ? ' (incl.)' : ''}</>}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-zinc-200 pt-4 dark:border-white/10">
          <div className="flex items-baseline justify-between gap-4 text-sm text-slate-600 dark:text-slate-300">
            <span>Advance <span className="text-xs text-slate-400">· {advanceRuleText(b.pricing)}</span></span>
            <span className="tabular-nums">{formatPaise(b.pricing.advancePaise)}</span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-4">
            <span className="font-display text-xl font-bold tracking-tight text-[#0f172b] dark:text-white">TOTAL</span>
            <span className="font-display text-3xl font-bold tabular-nums text-violet-600 dark:text-violet-300">{formatPaise(b.totalPaise)}</span>
          </div>
        </div>

        {b.rewards && (b.rewards.pointsRedeemed > 0 || b.rewards.earnedAt) && (
          <div className="mt-4 space-y-1 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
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

        <div className="pb-4" />
      </div>
      <div style={TEETH_DOWN} className="h-2.5 bg-white dark:bg-[#12172a]" />
    </div>
  )
}

function PaymentsCard({ b, onRecord, onRemove, canRemove, onRefund }: { b: BookingDetail; onRecord?: () => void; onRemove: (p: BookingPayment) => void; canRemove: boolean; onRefund?: () => void }) {
  const refunds = useBookingRefunds(b.id)
  const list = refunds.data?.refunds ?? []
  const canStillRefund = (refunds.data?.payments ?? []).some((p) => p.refundablePaise > 0)
  return (
    <SoftCard>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-base text-slate-700 dark:text-slate-200"><Wallet className="h-4 w-4 text-violet-500 dark:text-violet-300" aria-hidden="true" />Payments</p>
        <div className="flex gap-2">
          {onRefund && canStillRefund && <Button size="sm" variant="secondary" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={onRefund}>Refund</Button>}
          {onRecord && b.balanceDuePaise > 0 && <Button size="sm" leftIcon={<IndianRupee className="h-4 w-4" />} onClick={onRecord}>Record payment</Button>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-slate-500 dark:text-slate-400">
        <StatusBadge status={b.paymentStatus} map={PAYMENT_STATUS_BADGE} />
        <span>{formatPaise(b.amountPaidPaise)} paid · {formatPaise(b.balanceDuePaise)} due{b.refundedPaise ? ` · ${formatPaise(b.refundedPaise)} refunded` : ''}</span>
      </div>

      {b.payments.length ? (
        <ul className="mt-4 divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-white/[0.06] dark:border-white/[0.06]">
          {b.payments.map((p) => (
            <li key={p.id} className="flex items-start justify-between gap-3 py-3.5">
              <div className="min-w-0">
                <p className="flex items-baseline gap-2">
                  <span className="font-display text-base font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(p.amountPaise)}</span>
                  <span className="text-[13px] text-slate-500 dark:text-slate-400">{PAYMENT_METHOD_LABELS[p.method]}</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {formatDateTime(p.receivedAt)}{p.recordedBy ? ` · by ${p.recordedBy.name}` : ''}{p.reference ? ` · ref ${p.reference}` : ''}{p.note ? ` · ${p.note}` : ''}
                </p>
              </div>
              {canRemove && (MANUAL_PAYMENT_METHODS as readonly string[]).includes(p.method) && !list.some((r) => r.source.paymentId === p.id && r.status !== 'failed') && (
                <IconButton size="sm" label="Remove payment" onClick={() => onRemove(p)}><Trash2 className="h-4 w-4" /></IconButton>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 border-t border-zinc-100 pt-5 text-sm text-slate-400 dark:border-white/[0.06]">No payments yet.</p>}

      {list.length > 0 && (
        <div className="mt-2">
          <p className="text-base text-slate-700 dark:text-slate-200">Refunds</p>
          <ul className="mt-2 divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {list.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <p className="flex items-baseline gap-2">
                    <span className="font-display text-base font-bold tabular-nums text-rose-600 dark:text-rose-300">−{formatPaise(r.amountPaise)}</span>
                    <span className="text-[13px] text-slate-500 dark:text-slate-400">{REFUND_METHOD_SHORT[r.method]}</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{formatDateTime(r.createdAt)}{r.createdBy ? ` · by ${r.createdBy.name}` : ''} · {r.reason}{r.reference ? ` · ref ${r.reference}` : ''}</p>
                </div>
                <StatusBadge status={r.status} map={REFUND_STATUS_BADGE} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </SoftCard>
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
    <SoftCard>
      <div className="flex items-baseline justify-between gap-3">
        <p className="flex items-center gap-2 text-base text-slate-700 dark:text-slate-200"><CreditCard className="h-4 w-4 text-violet-500 dark:text-violet-300" aria-hidden="true" />Online payment attempts</p>
        <p className="text-xs text-slate-400">newest first</p>
      </div>
      {refunds.length > 0 && (
        <p role="alert" className="mt-4 flex gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><strong>Refund needed:</strong> {refunds.map((a) => `${formatPaise(a.amountPaise)} (${a.gatewayPaymentId})`).join(', ')} was paid after the slot hold expired. Refund it from Payments → Refund queue.</span>
        </p>
      )}
      <ul className="mt-4 divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-white/[0.06] dark:border-white/[0.06]">
        {attempts.map((a) => (
          <li key={a.id} className="flex items-start justify-between gap-3 py-3.5">
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-base font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(a.amountPaise)}</span>
                <span className="text-[13px] text-slate-500 dark:text-slate-400">{a.payFull ? 'full amount' : 'advance'} · {providerName(a.provider)}{a.provider !== 'dev' && a.mode === 'test' ? ' (test)' : ''}</span>
              </p>
              <p className="mt-1 break-all text-xs leading-relaxed text-slate-400">
                {formatDateTime(a.paidAt ?? a.failedAt ?? a.createdAt)} · order {a.orderId}
                {a.gatewayPaymentId ? ` · payment ${a.gatewayPaymentId}` : ''}
                {a.confirmedVia && a.status === 'paid' ? ` · confirmed by ${VIA_LABEL[a.confirmedVia]}` : ''}
              </p>
              {a.status === 'failed' && a.failureReason && <p className="mt-1 text-xs text-red-600">{a.failureReason}</p>}
              {a.status === 'created' && a.lastFailure && <p className="mt-1 text-xs text-amber-700">Last try failed: {a.lastFailure.description}</p>}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge tone={ATTEMPT_BADGE[a.status].tone} dot>{ATTEMPT_BADGE[a.status].label}</Badge>
              {a.refundNeeded && <Badge tone="danger">Refund needed</Badge>}
            </div>
          </li>
        ))}
      </ul>
    </SoftCard>
  )
}

type EventKind = 'status' | 'move' | 'edit'
const EVENT_DOT: Record<EventKind, string> = { status: 'bg-violet-500', move: 'bg-sky-500', edit: 'bg-amber-500' }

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
    <SoftCard>
      <div className="flex items-baseline justify-between gap-3">
        <p className="flex items-center gap-2 text-base text-slate-700 dark:text-slate-200"><History className="h-4 w-4 text-violet-500 dark:text-violet-300" aria-hidden="true" />History</p>
        <p className="text-xs text-slate-400">{events.length} update{events.length === 1 ? '' : 's'}, newest first</p>
      </div>
      <ol className="relative mt-5">
        <span aria-hidden="true" className="absolute bottom-2 left-[5px] top-2 w-px bg-zinc-200 dark:bg-white/10" />
        {events.map((e, i) => {
          return (
            <li key={i} className="relative pb-6 pl-7 last:pb-0">
              <span aria-hidden="true" className={cn('absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full ring-4 ring-white dark:ring-[#12172a]', EVENT_DOT[e.kind])} />
              <p className="text-sm font-semibold leading-snug text-[#0f172b] dark:text-white">{e.text}</p>
              {e.note && <p className="mt-1 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{e.note}</p>}
              <p className="mt-1.5 text-xs text-slate-400">{formatDateTime(e.at)}{e.by ? ` · ${e.by}` : ''}</p>
            </li>
          )
        })}
      </ol>
    </SoftCard>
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

      {/* hero: a boarding-pass style ticket, with the actions underneath */}
      <section className="mb-6 overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
        <div className="flex flex-col lg:flex-row">
          {/* spine */}
          <div className="flex items-center justify-center bg-[linear-gradient(180deg,#8b5cf6,#4f46e5)] px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.32em] text-white/90 lg:w-14 lg:px-0 lg:py-0 lg:[writing-mode:vertical-rl] lg:rotate-180">
            Booking pass
          </div>

          {/* main part */}
          <div className="min-w-0 flex-1 p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <Link to="/bookings?view=list" className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-zinc-200 dark:bg-white/[0.07] dark:text-slate-200 dark:hover:bg-white/[0.12]">
                <ArrowLeft className="h-3.5 w-3.5" /> Bookings
              </Link>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-300">{SOURCE_LABELS[b.source]} booking</span>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
              {([
                ['Booking no.', <span key="n" className="font-display text-2xl font-bold tracking-tight">{b.bookingNumber}</span>, 'col-span-2 sm:col-span-3 xl:col-span-2'],
                ['Status', <span key="s" className="flex flex-wrap gap-1.5"><StatusBadge status={b.status} map={BOOKING_STATUS_BADGE} /><StatusBadge status={b.paymentStatus} map={PAYMENT_STATUS_BADGE} /></span>, 'col-span-2'],
                ['Theatre', b.theatre.name, ''],
                ['Date', formatDate(b.date), ''],
                ['Time', `${formatTime(b.slotStart)} – ${formatTime(b.slotEnd)}`, ''],
                ['Guests', `${b.guests}${b.kids ? ` (incl. ${b.kids} ${b.kids === 1 ? 'kid' : 'kids'}${countsKids(b) ? ' under 5' : ''})` : ''}`, ''],
              ] as const).map(([k, v, span]) => (
                <div key={k} className={span}>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{k}</dt>
                  <dd className="mt-1.5 font-display text-[16px] font-semibold leading-snug text-[#0f172b] dark:text-white">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 border-t border-zinc-100 pt-4 text-xs text-slate-500 dark:border-white/[0.06] dark:text-slate-400">Created {formatDateTime(b.createdAt)}{b.createdBy ? ` by ${b.createdBy.name}` : ''}</p>
          </div>

          {/* stub: the money, split off by a tear line */}
          <div className="relative bg-[#2b1857] p-6 text-white sm:p-7 lg:w-72 lg:shrink-0">
            {/* scalloped tear edge: a row of half-circles cut out of the stub */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[5px] [--pg:#F6F7FB] dark:[--pg:#090b16] [background:radial-gradient(circle_at_50%_0,var(--pg)_0_4.5px,transparent_5px)_0_0/14px_100%_repeat-x] lg:inset-x-auto lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[5px] lg:[background:radial-gradient(circle_at_0_50%,var(--pg)_0_4.5px,transparent_5px)_0_0/100%_14px_repeat-y]" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-200/70">Total</p>
            <p className="mt-1.5 whitespace-nowrap font-display text-[34px] font-bold leading-none tabular-nums tracking-tight"><AnimatedNumber value={formatPaise(b.totalPaise)} /></p>
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15" role="img" aria-label="Share of the total paid">
              <div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${b.totalPaise > 0 ? Math.min(100, Math.round((b.amountPaidPaise / b.totalPaise) * 100)) : 0}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-200/70">Paid</p>
                <p className="mt-1 whitespace-nowrap font-display text-lg font-bold tabular-nums text-emerald-300"><AnimatedNumber value={formatPaise(b.amountPaidPaise)} /></p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-200/70">Due</p>
                <p className={cn('mt-1 whitespace-nowrap font-display text-lg font-bold tabular-nums', b.balanceDuePaise > 0 ? 'text-amber-300' : 'text-white/60')}><AnimatedNumber value={formatPaise(b.balanceDuePaise)} /></p>
              </div>
            </div>
          </div>
        </div>
        <div>
              <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 px-6 py-4 empty:hidden dark:border-white/[0.06] sm:px-8 [&_button]:h-10 [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-zinc-100 [&_button]:px-4 [&_button]:font-semibold [&_button]:text-slate-700 [&_button]:shadow-none [&_button:hover]:bg-zinc-200 dark:[&_button]:bg-white/[0.07] dark:[&_button]:text-slate-100 dark:[&_button:hover]:bg-white/[0.12]">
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

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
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
              <BookingTimeline b={b} />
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
          <BookingMessagesCard bookingId={b.id} />
        </div>

        <div className="space-y-6">
          <section className="rounded-[28px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-base text-slate-700 dark:text-slate-200"><UserRound className="h-4 w-4 text-violet-500 dark:text-violet-300" aria-hidden="true" />Customer</p>
              {editable && (
                <button type="button" onClick={edit.open} aria-label="Edit details" className="focus-ring -mr-1.5 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-zinc-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <p className="mt-3 truncate font-display text-2xl font-bold leading-tight tracking-tight text-[#0f172b] dark:text-white">{b.customer.name}</p>
            <p className={cn('mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium', b.consentWhatsapp ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400')}>
              <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', b.consentWhatsapp ? 'bg-emerald-500' : 'bg-slate-300')} />
              WhatsApp {b.consentWhatsapp ? 'agreed' : 'not agreed'}
            </p>

            <dl className="mt-5 divide-y divide-zinc-100 border-y border-zinc-100 text-sm dark:divide-white/[0.06] dark:border-white/[0.06]">
              <div className="flex items-center gap-3 py-3">
                <dt className="w-14 text-xs text-slate-400">Mobile</dt>
                <dd className="font-semibold tabular-nums text-[#0f172b] dark:text-white">{b.customer.mobile}</dd>
              </div>
              {b.customer.email && (
                <div className="flex items-center gap-3 py-3">
                  <dt className="w-14 text-xs text-slate-400">Email</dt>
                  <dd className="min-w-0 truncate font-semibold text-[#0f172b] dark:text-white">{b.customer.email}</dd>
                </div>
              )}
            </dl>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <a href={`tel:+91${b.customer.mobile}`} className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-full bg-sky-50 text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"><Phone className="h-4 w-4" /> Call</a>
              <a href={whatsappLink(b.customer.mobile, `Hi ${b.customer.name}, about your BOB Talkies booking ${b.bookingNumber}`)} target="_blank" rel="noreferrer" className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-full bg-emerald-50 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
            </div>
            {b.passToken && (
              <a href={`/pass/${b.passToken}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-300">
                Customer's entry pass <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </section>
          <HistoryCard b={b} />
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
