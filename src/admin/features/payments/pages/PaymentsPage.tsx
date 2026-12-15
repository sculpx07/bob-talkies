import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { AlertTriangle, Banknote, CheckCircle2, CreditCard, Globe, HandCoins, IndianRupee, Landmark, ReceiptIndianRupee, RefreshCw, RotateCcw, Smartphone, Undo2, Wallet } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Card, CardList, EmptyState, ErrorState, FILTER_LOOK, LoadingBlock, Pagination, ROW_CARD, SearchInput, Select, SortPills, StatCard, StatusBadge, Tabs, useToast,
  SOFT_TONES, type SoftTone,
} from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate, formatDateTime, formatTime, timeAgo } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { PERMISSIONS } from '@/admin/types/permissions'
import { BOOKING_STATUS_BADGE, PAYMENT_METHOD_LABELS } from '@/admin/features/bookings/constants'
import type { PaymentMethod } from '@/admin/features/bookings/types'
import { useTheatreOptions } from '@/admin/features/theatres/api'
import { presetRange } from '@/admin/features/reports/utils'
import { useCheckRefund, usePayments, useRefundQueue, useRefunds } from '../api'
import { REFUND_METHOD_SHORT, REFUND_STATUS_BADGE, isGatewayRefund, providerName } from '../constants'
import { RefundModal } from '../components/RefundModal'
import type { ReceivedPayment, Refund, RefundMethod, RefundQueueItem, RefundStatus } from '../types'

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'all', label: 'All time' },
]
function periodRange(period: string): { from?: string; to?: string } {
  if (period === 'all') return {}
  if (period === 'today') { const t = presetRange('last7').to; return { from: t, to: t } }
  return presetRange(period as 'last7' | 'last30' | 'thisMonth' | 'lastMonth')
}

const BookingCell = ({ b }: { b: { id: string; bookingNumber: string; name: string; theatre?: string; date: string; slotStart: string } }) => (
  <div className="min-w-0">
    <Link to={`/bookings/${b.id}`} className="font-mono text-xs font-semibold text-violet-700 hover:underline">{b.bookingNumber}</Link>
    <p className="truncate text-xs text-slate-600">{b.name}</p>
    <p className="text-xs text-slate-400">{[b.theatre, formatDate(b.date), formatTime(b.slotStart)].filter(Boolean).join(' · ')}</p>
  </div>
)

const METHOD_LOOK: Record<PaymentMethod, { icon: React.ReactNode; tone: SoftTone }> = {
  cash: { icon: <Banknote />, tone: 'emerald' },
  upi: { icon: <Smartphone />, tone: 'violet' },
  card: { icon: <CreditCard />, tone: 'sky' },
  bank_transfer: { icon: <Landmark />, tone: 'amber' },
  online: { icon: <Globe />, tone: 'fuchsia' },
  ne: { icon: <Landmark />, tone: 'amber' },
  c_upi: { icon: <Smartphone />, tone: 'violet' },
  l_upi: { icon: <Smartphone />, tone: 'violet' },
  bp: { icon: <Wallet />, tone: 'orange' },
  swipe_credit: { icon: <CreditCard />, tone: 'sky' },
  swipe_debit: { icon: <CreditCard />, tone: 'sky' },
}
const Tile = ({ tone, children }: { tone: SoftTone; children: React.ReactNode }) => (
  <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl [&>svg]:h-5 [&>svg]:w-5', SOFT_TONES[tone])}>{children}</span>
)
const Meta = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p><div className="mt-0.5 text-sm text-slate-700 dark:text-slate-200">{children}</div></div>
)
const DASH = <span className="text-slate-300 dark:text-slate-600">—</span>

// ---------------------------------------------------------------- received

function ReceivedTab() {
  const [f, setFilters, reset] = useUrlFilters({ page: 1, period: 'last30', method: '', theatre: '', search: '', sort: '-receivedAt' })
  const theatres = useTheatreOptions()
  const query = usePayments({ page: f.page, limit: 25, sort: f.sort, ...periodRange(f.period), method: (f.method || undefined) as PaymentMethod | undefined, theatre: f.theatre || undefined, search: f.search || undefined })
  const s = query.data?.summary

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Received" value={formatPaise(s?.receivedPaise ?? 0)} icon={<Wallet />} tone="success" loading={query.isLoading} hint={s ? `${s.count} payment${s.count === 1 ? '' : 's'}` : undefined} />
        <StatCard label="Refunded" value={formatPaise(s?.refundedPaise ?? 0)} icon={<Undo2 />} tone={s?.refundedPaise ? 'danger' : 'neutral'} loading={query.isLoading} hint={s ? `${s.refundCount} refund${s.refundCount === 1 ? '' : 's'} completed in this period` : undefined} />
        <StatCard label="Net" value={formatPaise(s?.netPaise ?? 0)} icon={<IndianRupee />} tone="brand" loading={query.isLoading} hint={f.method ? 'For this method (refunds not taken off)' : 'Received minus refunded'} />
      </div>
      {s && s.byMethod.length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs">
          {s.byMethod.map((m) => (
            <span key={m.method} className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-semibold', SOFT_TONES[METHOD_LOOK[m.method].tone])}>{PAYMENT_METHOD_LABELS[m.method]}<span className="tabular-nums">{formatPaise(m.amountPaise)}</span><span className="rounded-full bg-white/70 px-1.5 text-[11px] dark:bg-white/10">{m.count}</span></span>
          ))}
        </div>
      )}
      <div className={FILTER_LOOK}>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Booking no., name, mobile, reference" />
          <div className="w-40"><Select aria-label="Period" value={f.period} onChange={(e) => setFilters({ period: e.target.value })} options={PERIODS} /></div>
          <div className="w-40"><Select aria-label="Method" value={f.method} onChange={(e) => setFilters({ method: e.target.value })} placeholder="Any method" options={Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label }))} /></div>
          <div className="w-40"><Select aria-label="Theatre" value={f.theatre} onChange={(e) => setFilters({ theatre: e.target.value })} placeholder="Any theatre" options={(theatres.data ?? []).map((t) => ({ value: t.id, label: t.name }))} /></div>
          {(f.search || f.method || f.theatre || f.period !== 'last30') && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        <SortPills sorts={[{ field: 'receivedAt', label: 'Received' }, { field: 'amount', label: 'Amount' }]} sort={f.sort} onChange={(sort) => setFilters({ sort })} />
      </div>
      <CardList
        rows={query.data?.payments}
        rowKey={(p) => p.id}
        loading={query.isLoading}
        placeholder={query.isPlaceholderData}
        error={query.error}
        onRetry={() => query.refetch()}
        empty={<EmptyState icon={<ReceiptIndianRupee className="h-5 w-5" />} title="No payments in this period" />}
        render={(p: ReceivedPayment) => {
          const look = METHOD_LOOK[p.method]
          const day = new Date(p.receivedAt)
          const name = p.booking.customerName || ''
          const ini = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'BT'
          return (
            <div className="group grid items-center gap-x-6 gap-y-4 rounded-[28px] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_14px_32px_-24px_rgba(79,70,229,0.35)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(20,19,24,0.04),0_22px_44px_-22px_rgba(79,70,229,0.5)] dark:bg-[#12172a] dark:shadow-none dark:hover:bg-[#161c33] md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_auto_auto]">
              {/* who */}
              <div className="flex min-w-0 items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8b5cf6,#4f46e5)] font-display text-sm font-bold text-white shadow-[0_0_0_4px_rgba(124,58,237,0.12)]">{ini}</span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{name || '—'}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{[p.booking.theatreName, formatDate(p.booking.date), formatTime(p.booking.slotStart)].join(' · ')}</p>
                  <p className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                    <Link to={`/bookings/${p.booking.id}`} className="rounded-full bg-violet-50 px-2 py-0.5 font-mono font-semibold text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300">{p.booking.bookingNumber}</Link>
                    <StatusBadge status={p.booking.status} map={BOOKING_STATUS_BADGE} />
                  </p>
                </div>
              </div>

              {/* when: a small calendar tile, then the date, time and who took it */}
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-slate-50 leading-none dark:bg-white/[0.06]">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-300">{format(day, 'MMM')}</span>
                  <span className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">{format(day, 'd')}</span>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{formatDateTime(p.receivedAt)}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">by {p.recordedBy?.name ?? (p.method === 'online' ? 'Website' : '—')}{p.reference ? <> · <span className="font-mono">{p.reference}</span></> : null}</p>
                </div>
              </div>

              <span className={cn('inline-flex items-center gap-1.5 justify-self-start rounded-full px-3 py-1.5 text-[13px] font-semibold md:justify-self-end [&>svg]:h-3.5 [&>svg]:w-3.5', SOFT_TONES[look.tone])}>{look.icon}{PAYMENT_METHOD_LABELS[p.method]}</span>

              <div className="flex flex-col items-start gap-1 tabular-nums md:items-end">
                <span className="font-display text-lg font-bold leading-none text-slate-900 dark:text-white">{formatPaise(p.amountPaise)}</span>
                {p.refundedPaise > 0 && <span className="text-xs font-semibold text-rose-600 dark:text-rose-300">−{formatPaise(p.refundedPaise)} refunded</span>}
              </div>
            </div>
          )
        }}
      />
      <div className="empty:hidden [&>div]:border-t-0 [&>div]:px-1"><Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} /></div>
    </div>
  )
}

// ---------------------------------------------------------------- to refund

type RefundTarget = { bookingId: string; bookingNumber: string; preselect?: string; reason: string }

function QueueTab({ onRefund, canRefund }: { onRefund: (t: RefundTarget) => void; canRefund: boolean }) {
  const queue = useRefundQueue()
  if (queue.isLoading) return <LoadingBlock />
  if (queue.error) return <ErrorState error={queue.error} retry={() => queue.refetch()} />
  const items = queue.data ?? []
  if (!items.length) {
    return <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="Nothing to refund" description="Online payments that came too late and cancellations inside the refund window show up here." />
  }
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 sm:max-w-xl">
        <div className="rounded-2xl bg-white px-5 py-4 ring-1 ring-zinc-200/70 dark:bg-[#12172a] dark:ring-white/[0.07]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Waiting</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0f172b] dark:text-white">{items.length}</p>
        </div>
        <div className="rounded-2xl bg-white px-5 py-4 ring-1 ring-zinc-200/70 dark:bg-[#12172a] dark:ring-white/[0.07]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">To give back</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-400">{formatPaise(items.reduce((n, i) => n + i.owedPaise, 0))}</p>
        </div>
      </div>
      <ul className="space-y-4">
        {items.map((i: RefundQueueItem) => (
          <li key={`${i.kind}-${i.paymentOrderId ?? i.booking.id}`} className={cn(ROW_CARD, '!p-0 overflow-hidden')}>
            <div className="flex flex-wrap items-center justify-between gap-5 p-5 md:p-6">
              <div className="flex min-w-0 items-center gap-4">
                <Tile tone={i.kind === 'order' ? 'amber' : 'violet'}><HandCoins /></Tile>
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold text-[#0f172b] dark:text-white">{i.booking.customer.name}</p>
                  <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{i.booking.customer.mobile}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Link to={`/bookings/${i.booking.id}`} className="rounded-full bg-violet-50 px-2.5 py-0.5 font-mono font-semibold text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-200">{i.booking.bookingNumber}</Link>
                    <span>{[i.booking.theatre?.name, formatDate(i.booking.date), formatTime(i.booking.slotStart)].filter(Boolean).join(' · ')}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-display text-3xl font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(i.owedPaise)}</span>
                {canRefund && <Button className="!h-11 !rounded-full !px-6" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => onRefund({ bookingId: i.booking.id, bookingNumber: i.booking.bookingNumber, preselect: i.paymentOrderId, reason: i.kind === 'order' ? 'Paid after the slot hold expired' : 'Cancelled within the refund window' })}>Refund</Button>}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-5 pt-0 text-xs text-slate-500 dark:text-slate-400 md:px-6">
              <span className="font-medium text-slate-700 dark:text-slate-200">{i.reason}</span>
              <span>{i.provider && i.provider !== 'dev' ? `Paid via ${providerName(i.provider)} · ` : ''}{timeAgo(i.since)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------- refunds

function RefundsTab({ canRefund }: { canRefund: boolean }) {
  const toast = useToast()
  const check = useCheckRefund()
  const [f, setFilters, reset] = useUrlFilters({ page: 1, status: '', method: '', search: '', sort: '-createdAt' })
  const query = useRefunds({ page: f.page, limit: 25, sort: f.sort, status: (f.status || undefined) as RefundStatus | undefined, method: (f.method || undefined) as RefundMethod | undefined, search: f.search || undefined })

  return (
    <div className="space-y-4">
      <div className={FILTER_LOOK}>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Booking no., name or mobile" />
          <div className="w-40"><Select aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={Object.entries(REFUND_STATUS_BADGE).map(([value, b]) => ({ value, label: b.label }))} /></div>
          <div className="w-40"><Select aria-label="Refunded by" value={f.method} onChange={(e) => setFilters({ method: e.target.value })} placeholder="Any method" options={Object.entries(REFUND_METHOD_SHORT).map(([value, label]) => ({ value, label }))} /></div>
          {(f.search || f.status || f.method) && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        <SortPills sorts={[{ field: 'createdAt', label: 'Date' }, { field: 'amountPaise', label: 'Amount' }]} sort={f.sort} onChange={(sort) => setFilters({ sort })} />
      </div>
      <CardList
        rows={query.data?.refunds}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        placeholder={query.isPlaceholderData}
        error={query.error}
        onRetry={() => query.refetch()}
        empty={<EmptyState icon={<Undo2 className="h-5 w-5" />} title="No refunds yet" />}
        render={(r: Refund) => {
          const tone: SoftTone = r.status === 'failed' ? 'rose' : r.status === 'pending' ? 'amber' : 'emerald'
          const meta = [formatDateTime(r.createdAt), r.createdBy && `by ${r.createdBy.name}`, r.reference && `ref ${r.reference}`, r.gateway?.refundId].filter(Boolean).join(' · ')
          return (
            <div className={cn(ROW_CARD, '!p-0 overflow-hidden')}>
              <div className="flex flex-wrap items-center justify-between gap-5 p-5 md:p-6">
                <div className="flex min-w-0 items-center gap-4">
                  <Tile tone={tone}><Undo2 /></Tile>
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-[#0f172b] dark:text-white">{r.booking.customer.name}</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Link to={`/bookings/${r.booking.id}`} className="rounded-full bg-violet-50 px-2.5 py-0.5 font-mono font-semibold text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-200">{r.booking.bookingNumber}</Link>
                      <span>{[r.booking.theatre?.name, formatDate(r.booking.date), formatTime(r.booking.slotStart)].filter(Boolean).join(' · ')}</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="font-display text-3xl font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(r.amountPaise)}</span>
                    <span className="flex items-center gap-2"><span className="text-xs font-semibold text-slate-500 dark:text-slate-400">via {REFUND_METHOD_SHORT[r.method]}</span><StatusBadge status={r.status} map={REFUND_STATUS_BADGE} /></span>
                  </div>
                  {canRefund && r.status === 'pending' && isGatewayRefund(r.method) && (
                    <Button variant="secondary" className="!h-10 !rounded-full" leftIcon={<RefreshCw className="h-4 w-4" />} loading={check.isPending && check.variables === r.id}
                      onClick={() => check.mutate(r.id, {
                        onSuccess: (x) => toast.success(x.status === 'processed' ? 'Refund completed' : x.status === 'failed' ? `Refund failed at ${REFUND_METHOD_SHORT[x.method]}` : `Still processing at ${REFUND_METHOD_SHORT[x.method]}`),
                        onError: (err) => toast.error('Could not check', errorMessage(err)),
                      })}>
                      Check status
                    </Button>
                  )}
                </div>
              </div>
              {r.status === 'failed' && r.failureReason && (
                <div className="mx-5 mb-4 flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-700 dark:bg-rose-500/10 dark:text-rose-300 md:mx-6">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{r.failureReason}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-5 pt-0 text-xs text-slate-500 dark:text-slate-400 md:px-6">
                <span className="font-medium text-slate-700 dark:text-slate-200">{r.reason}</span>
                <span>{meta}</span>
              </div>
            </div>
          )
        }}
      />
      <div className="empty:hidden [&>div]:border-t-0 [&>div]:px-1"><Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} /></div>
    </div>
  )
}

// ---------------------------------------------------------------- page

/** Admin → Payments: money received, what is waiting to be refunded, and refunds. */
export default function PaymentsPage() {
  const { can } = useAuth()
  const canRefund = can(PERMISSIONS.PAYMENTS_REFUND)
  const [f, setFilters] = useUrlFilters({ tab: 'received' })
  const queue = useRefundQueue()
  const [target, setTarget] = useState<RefundTarget | null>(null)

  return (
    <>
      <PageHeader title="Payments" description="Money received from every booking, refunds, and what is waiting to be refunded." />
      <Tabs
        value={f.tab}
        onValueChange={(tab) => setFilters({ tab })}
        items={[
          { value: 'received', label: 'Received', content: <ReceivedTab /> },
          { value: 'queue', label: 'To refund', count: queue.data?.length, content: <QueueTab canRefund={canRefund} onRefund={setTarget} /> },
          { value: 'refunds', label: 'Refunds', content: <RefundsTab canRefund={canRefund} /> },
        ]}
      />
      {target && (
        <RefundModal
          open
          onOpenChange={(o) => !o && setTarget(null)}
          bookingId={target.bookingId}
          bookingNumber={target.bookingNumber}
          preselect={target.preselect}
          defaultReason={target.reason}
        />
      )}
    </>
  )
}
