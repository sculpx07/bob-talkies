import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { ArrowDown, ArrowLeft, ArrowUp, Ban, ChevronRight, Gift, History, Hourglass, Star, Users } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Card, CardBody, CardHeader, DataTable, EmptyState, ErrorState, FormField, Input, LoadingBlock, Modal, Pagination, SearchInput, Select, Skeleton, StatCard, StatusBadge, Tabs, useToast,
  type Column,
} from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useAdjustPoints, useCustomerRewards, useReferrals, useRejectReferral, useRewardActivity, useRewardsCustomers } from '../api'
import { REFERRAL_STATUS_BADGE, REWARD_TYPE_LABELS } from '../constants'
import type { ActivityEntry, Referral, ReferralStatus, RewardEntry, RewardsCustomerRow, RewardsCustomersParams, RewardType } from '../types'

const MOBILE_RE = /^[6-9]\d{9}$/
const pts = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('en-IN')} pts`
const PointsCell = ({ n }: { n: number }) => <span className={cn('font-semibold tabular-nums', n > 0 ? 'text-emerald-700' : 'text-red-600')}>{pts(n)}</span>

// ---------------------------------------------------------------- customer

function AdjustModal({ mobile, open, onOpenChange }: { mobile: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const toast = useToast()
  const adjust = useAdjustPoints(mobile)
  const [mode, setMode] = useState<'add' | 'remove'>('add')
  const [points, setPoints] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const n = Number(points)

  const submit = async () => {
    setError('')
    if (!Number.isInteger(n) || n <= 0) return setError('Enter whole points, more than 0')
    if (note.trim().length < 3) return setError('Say why (at least 3 characters)')
    try {
      await adjust.mutateAsync({ points: mode === 'add' ? n : -n, note: note.trim() })
      toast.success(`${mode === 'add' ? 'Added' : 'Took away'} ${n.toLocaleString('en-IN')} pts`)
      setPoints(''); setNote(''); onOpenChange(false)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Adjust BOB Points" description={`For ${mobile}. Every change is kept in the customer's history with your name.`}
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={adjust.isPending}>Cancel</Button>
        <Button variant={mode === 'remove' ? 'danger' : 'primary'} onClick={submit} loading={adjust.isPending}>{mode === 'add' ? 'Add points' : 'Take away points'}</Button>
      </>}>
      <div className="space-y-4">
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Change" required>
            {(f) => <Select {...f} value={mode} onChange={(e) => setMode(e.target.value as 'add' | 'remove')} options={[{ value: 'add', label: 'Add points' }, { value: 'remove', label: 'Take away points' }]} />}
          </FormField>
          <FormField label="Points" required>
            {(f) => <Input {...f} type="number" min={1} trailing="pts" value={points} onChange={(e) => setPoints(e.target.value)} />}
          </FormField>
        </div>
        <FormField label="Reason" required hint="e.g. Goodwill for a delayed show">
          {(f) => <Input {...f} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />}
        </FormField>
      </div>
    </Modal>
  )
}

const FILTER_LOOK = [
  '[&_input]:rounded-full [&_input]:border [&_input]:border-zinc-200/80 [&_input]:bg-white [&_input]:shadow-none [&_input]:text-[13px]',
  '[&_.field]:rounded-full [&_.field]:border [&_.field]:border-zinc-200/80 [&_.field]:bg-white [&_.field]:shadow-none [&_.field]:text-[13px]',
  '[&_button]:rounded-full',
  'dark:[&_input]:border-white/10 dark:[&_input]:bg-[#12172a] dark:[&_.field]:border-white/10 dark:[&_.field]:bg-[#12172a]',
].join(' ')

const CUSTOMER_SORTS = [
  { field: 'lastBookingAt', label: 'Last booking' }, { field: 'balance', label: 'Points' }, { field: 'pending', label: 'Pending' }, { field: 'bookings', label: 'Bookings' }, { field: 'name', label: 'Name' },
]

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '#'

function CustomerRow({ c, onOpen }: { c: RewardsCustomerRow; onOpen: () => void }) {
  const pending = c.pending.bookingPoints + c.pending.referralPoints
  const pendingNote = [
    c.pending.awaitingBookings > 0 && `${c.pending.awaitingBookings} booking${c.pending.awaitingBookings === 1 ? '' : 's'} to complete`,
    c.pending.referralPoints > 0 && `${c.pending.referralPoints} referral`,
  ].filter(Boolean).join(' · ')
  const pct = c.bookings ? Math.round((c.completed / c.bookings) * 100) : 0
  return (
    <button
      type="button"
      onClick={onOpen}
      className="focus-ring group grid w-full items-center gap-x-6 gap-y-4 rounded-[28px] bg-white p-4 text-left shadow-[0_1px_2px_rgba(20,19,24,0.04),0_10px_28px_-20px_rgba(20,19,24,0.2)] ring-1 ring-zinc-200/70 dark:ring-white/[0.07] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-18px_rgba(79,70,229,0.45)] dark:bg-[#12172a] dark:shadow-none md:grid-cols-[minmax(0,1.3fr)_9rem_minmax(0,1fr)_minmax(0,1fr)_1.25rem] md:p-5"
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8b5cf6,#4f46e5)] font-display text-sm font-bold text-white">{initials(c.name)}</span>
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-bold text-[#0f172b] dark:text-white">{c.name || 'No name'}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{c.mobile}</span>
            {!c.customerId && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-500 dark:bg-white/[0.07] dark:text-slate-400">no website login yet</span>}
          </p>
        </div>
      </div>

      <div className={cn('rounded-2xl px-4 py-2.5 md:text-center', c.balance > 0 ? 'bg-violet-50 dark:bg-violet-500/15' : 'bg-zinc-50 dark:bg-white/[0.04]')}>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Points</p>
        <p className={cn('font-display text-lg font-bold tabular-nums', c.balance > 0 ? 'text-violet-700 dark:text-violet-200' : 'text-slate-400')}>{c.balance.toLocaleString('en-IN')}</p>
        {c.balance > 0 && <p className="text-[11px] text-slate-500 dark:text-slate-400">worth {formatPaise(c.valuePaise)}</p>}
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Pending</p>
        {pending ? (
          <>
            <span className="mt-1 inline-block rounded-full bg-amber-100 px-3 py-1 text-sm font-bold tabular-nums text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">+{pending.toLocaleString('en-IN')} pts</span>
            <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400">{pendingNote}</p>
          </>
        ) : <p className="mt-1 text-sm text-slate-300 dark:text-slate-600">None</p>}
      </div>

      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Bookings {c.regular && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">Regular</span>}
        </p>
        <p className="mt-1 text-sm text-[#0f172b] dark:text-white"><span className="font-bold tabular-nums">{c.completed}</span> <span className="text-slate-400">of {c.bookings} completed</span></p>
        {c.bookings > 0 && (() => {
          const n = Math.min(c.bookings, 10)
          const done = c.bookings > 10 ? Math.round((c.completed / c.bookings) * n) : c.completed
          return (
            <span className="mt-2 flex h-11 items-end gap-2" role="img" aria-label={`${c.completed} of ${c.bookings} completed`}>
              {Array.from({ length: n }, (_, i) => {
                const on = i < done
                return (
                  <span key={i} className="flex h-full w-2.5 flex-col items-center justify-end">
                    <span className={cn('relative w-[3px] rounded-full', on ? 'h-full bg-violet-300 dark:bg-violet-400/60' : 'h-3 bg-zinc-200 dark:bg-white/15')}>
                      <span className={cn('absolute -top-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full', on ? 'bg-violet-500 shadow-[0_2px_6px_-1px_rgba(124,58,237,0.7)]' : 'bg-zinc-300 dark:bg-white/25')} />
                    </span>
                  </span>
                )
              })}
            </span>
          )
        })()}
        <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">{c.lastBookingAt ? `Last: ${formatDateTime(c.lastBookingAt)}` : 'No bookings yet'}</p>
      </div>

      <ChevronRight className="hidden h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-500 md:block" />
    </button>
  )
}

/** All customers with their points; a row opens that customer. */
function CustomersList({ onOpen }: { onOpen: (mobile: string) => void }) {
  const [f, setFilters, reset] = useUrlFilters({ page: 1, show: '', search: '', sort: '-lastBookingAt' })
  const query = useRewardsCustomers({ page: f.page, limit: 25, sort: f.sort, search: f.search || undefined, show: (f.show || 'all') as RewardsCustomersParams['show'] })
  const s = query.data?.summary
  const sortField = f.sort.replace(/^-/, '')
  const sortDesc = f.sort.startsWith('-')
  const toggleSort = (field: string) => setFilters({ sort: sortField === field && !sortDesc ? `-${field}` : field })
  const rows = query.data?.customers

  return (
    <div className="space-y-4">
      {s && !s.enabled && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">BOB Points are switched off in Settings: nothing is earned or spent, and nothing is pending.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Points held by customers" value={`${(s?.pointsHeld ?? 0).toLocaleString('en-IN')} pts`} icon={<Star />} tone="brand" loading={query.isLoading} hint={s ? `Worth ${formatPaise(s.pointsHeldValuePaise)} · ${s.withPoints} customer${s.withPoints === 1 ? '' : 's'}` : undefined} />
        <StatCard label="Pending points" value={`${(s?.pendingPoints ?? 0).toLocaleString('en-IN')} pts`} icon={<Hourglass />} tone={s?.pendingPoints ? 'warning' : 'neutral'} loading={query.isLoading} hint={s ? `Added when ${s.awaitingBookings} confirmed booking${s.awaitingBookings === 1 ? ' is' : 's are'} completed` : undefined} />
        <StatCard label="Customers" value={String(s?.customers ?? 0)} icon={<Users />} loading={query.isLoading} hint="Website logins and everyone who booked" />
      </div>

      <div className={FILTER_LOOK}>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name or mobile" />
          <div className="w-52">
            <Select aria-label="Show" value={f.show} onChange={(e) => setFilters({ show: e.target.value })} placeholder="All customers"
              options={[{ value: 'points', label: 'Has points' }, { value: 'pending', label: 'Points pending' }]} />
          </div>
          {(f.search || f.show) && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Sort by</span>
          {CUSTOMER_SORTS.map(({ field, label }) => {
            const active = sortField === field
            return (
              <button key={field} type="button" onClick={() => toggleSort(field)} aria-pressed={active}
                className={cn('focus-ring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
                  active ? 'bg-white text-violet-700 shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)] ring-1 ring-zinc-200/70 dark:bg-[#2a3354] dark:text-white dark:ring-0 dark:shadow-none' : 'bg-zinc-100 text-slate-600 hover:text-violet-700 dark:bg-[#181e34] dark:text-slate-300 dark:hover:text-white')}>
                {label}
                {active && (sortDesc ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />)}
              </button>
            )
          })}
        </div>
      </div>

      {query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : query.isLoading ? (
        <div className="space-y-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 !rounded-[28px]" />)}</div>
      ) : !rows?.length ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title={f.search || f.show ? 'No customers match' : 'No customers yet'} description="Customers appear after their first booking or website sign-in." />
      ) : (
        <ul className={cn('space-y-3', query.isPlaceholderData && 'opacity-60')}>
          {rows.map((c) => <li key={c.mobile}><CustomerRow c={c} onOpen={() => onOpen(c.mobile)} /></li>)}
        </ul>
      )}
      <div className="empty:hidden [&>div]:border-t-0 [&>div]:px-1"><Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} /></div>
    </div>
  )
}

/** The list, or one customer's points and history (?mobile=…). */
function CustomerTab({ canAdjust }: { canAdjust: boolean }) {
  const [f, setFilters] = useUrlFilters({ mobile: '' })
  return MOBILE_RE.test(f.mobile)
    ? <CustomerDetail mobile={f.mobile} canAdjust={canAdjust} onBack={() => setFilters({ mobile: '' })} />
    : <CustomersList onOpen={(mobile) => setFilters({ mobile })} />
}

function CustomerDetail({ mobile, canAdjust, onBack }: { mobile: string; canAdjust: boolean; onBack: () => void }) {
  const [adjusting, setAdjusting] = useState(false)
  const query = useCustomerRewards(mobile)
  const r = query.data

  const historyColumns: Column<RewardEntry>[] = [
    { key: 'createdAt', header: 'When', cell: (e) => <span className="whitespace-nowrap text-xs text-slate-600">{formatDateTime(e.createdAt)}</span> },
    { key: 'type', header: 'What', cell: (e) => <span className="text-sm text-slate-800">{REWARD_TYPE_LABELS[e.type as RewardType] ?? e.label}</span> },
    { key: 'points', header: 'Points', align: 'right', cell: (e) => <PointsCell n={e.points} /> },
    { key: 'note', header: 'Details', hideOnMobile: true, cell: (e) => <span className="text-xs text-slate-500">{[e.note, e.by && `by ${e.by.name}`].filter(Boolean).join(' · ') || '—'}</span> },
  ]

  return (
    <div className="space-y-4">

      {query.isLoading ? <LoadingBlock /> : query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : r && (
        <>
          {!r.enabled && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">BOB Points are switched off in Settings: nothing is earned or spent right now.</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Balance" value={`${r.balance.toLocaleString('en-IN')} pts`} icon={<Star />} tone="brand" hint={`Worth ${formatPaise(r.valuePaise)}${r.upcomingPoints ? ` · +${r.upcomingPoints} on the way` : ''}`} />
            <StatCard label="Referrals" value={`${r.referral.rewarded} rewarded`} icon={<Users />} hint={`${r.referral.invited} invited${r.referral.code ? ` · code ${r.referral.code}` : ''}`} />
            <StatCard label="Completed bookings" value={String(r.repeatGuest.completedBookings)} icon={<Gift />} tone={r.repeatGuest.active ? 'success' : 'neutral'} hint={r.repeatGuest.active ? 'Regular customer' : `Regular after ${r.repeatGuest.needed}`} />
          </div>
          <Card className="overflow-hidden">
            <CardHeader
              title={r.customer.name || r.customer.mobile}
              description={<>{r.customer.mobile}{r.customer.referredBy && <> · referred by {r.customer.referredBy.name || r.customer.referredBy.mobile}</>}{!r.customer.id && ' · no account yet (made when they first earn or sign in)'}</>}
              actions={canAdjust ? <Button size="sm" variant="secondary" onClick={() => setAdjusting(true)}>Adjust points</Button> : undefined}
            />
            <DataTable
              columns={historyColumns}
              rows={r.history}
              rowKey={(e) => e.id}
              empty={<EmptyState icon={<History className="h-5 w-5" />} title="No points yet" />}
            />
            {r.history.length >= 30 && <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">Latest 30 changes. See Activity for everything.</p>}
          </Card>
          <AdjustModal mobile={mobile} open={adjusting} onOpenChange={setAdjusting} />
        </>
      )}
    </div>
  )
}

/** the soft panel that holds a list's filters and sort pills */
const PANEL = ''
const ROW = 'rounded-[28px] bg-white p-4 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_10px_28px_-20px_rgba(20,19,24,0.2)] dark:bg-[#12172a] dark:shadow-none ring-1 ring-zinc-200/70 dark:ring-white/[0.07] md:p-5'

function SortPills({ sorts, sort, onChange }: { sorts: Array<{ field: string; label: string }>; sort: string; onChange: (sort: string) => void }) {
  const field = sort.replace(/^-/, '')
  const desc = sort.startsWith('-')
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Sort by</span>
      {sorts.map((x) => {
        const active = field === x.field
        return (
          <button key={x.field} type="button" onClick={() => onChange(active && !desc ? `-${x.field}` : x.field)} aria-pressed={active}
            className={cn('focus-ring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
              active ? 'bg-white text-violet-700 shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)] ring-1 ring-zinc-200/70 dark:bg-[#2a3354] dark:text-white dark:ring-0 dark:shadow-none' : 'bg-zinc-100 text-slate-600 hover:text-violet-700 dark:bg-[#181e34] dark:text-slate-300 dark:hover:text-white')}>
            {x.label}
            {active && (desc ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />)}
          </button>
        )
      })}
    </div>
  )
}

/** loading / error / empty / list, as cards */
function CardList<T>({ rows, rowKey, loading, placeholder, error, onRetry, empty, render }: {
  rows: T[] | undefined
  rowKey: (r: T) => string
  loading: boolean
  placeholder: boolean
  error: unknown
  onRetry: () => void
  empty: React.ReactNode
  render: (r: T) => React.ReactNode
}) {
  if (error) return <ErrorState error={error} retry={onRetry} />
  if (loading) return <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 !rounded-[28px]" />)}</div>
  if (!rows?.length) return <>{empty}</>
  return <ul className={cn('space-y-3', placeholder && 'opacity-60')}>{rows.map((r) => <li key={rowKey(r)}>{render(r)}</li>)}</ul>
}

const PERSON_TONES = ['bg-[linear-gradient(135deg,#8b5cf6,#4f46e5)]', 'bg-[linear-gradient(135deg,#f59e0b,#f43f5e)]']

// ---------------------------------------------------------------- referrals

function ReferralsTab({ canAdjust }: { canAdjust: boolean }) {
  const toast = useToast()
  const reject = useRejectReferral()
  const [f, setFilters, reset] = useUrlFilters({ page: 1, status: '', search: '', sort: '-createdAt' })
  const query = useReferrals({ page: f.page, limit: 25, sort: f.sort, status: (f.status || undefined) as ReferralStatus | undefined, search: f.search || undefined })
  const [target, setTarget] = useState<Referral | null>(null)
  const [reason, setReason] = useState('')
  const counts = query.data?.counts

  const doReject = () => {
    if (!target || reason.trim().length < 3) return
    reject.mutate({ id: target.id, reason: reason.trim() }, {
      onSuccess: () => { toast.success('Referral rejected'); setTarget(null) },
      onError: (err) => toast.error('Could not reject', errorMessage(err)),
    })
  }

  const person = (p: { name: string; mobile: string }, tone: string, label: string) => (
    <div className="flex min-w-0 items-center gap-3">
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white', tone)}>{initials(p.name)}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="truncate text-sm font-bold text-[#0f172b] dark:text-white">{p.name || 'No name'}</p>
        <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{p.mobile}</p>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(REFERRAL_STATUS_BADGE) as ReferralStatus[]).map((st) => {
          const tone = { warning: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', danger: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' } as Record<string, string>
          return (
            <span key={st} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums', tone[REFERRAL_STATUS_BADGE[st].tone] ?? 'bg-zinc-100 text-slate-600 dark:bg-white/10 dark:text-slate-300')}>
              {REFERRAL_STATUS_BADGE[st].label}<span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] dark:bg-white/10">{counts?.[st] ?? 0}</span>
            </span>
          )
        })}
      </div>

      <div className={cn(PANEL, FILTER_LOOK)}>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name, mobile or referral code" />
          <div className="w-56"><Select aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={Object.entries(REFERRAL_STATUS_BADGE).map(([value, b]) => ({ value, label: b.label }))} /></div>
          {(f.search || f.status) && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        <SortPills sorts={[{ field: 'createdAt', label: 'Joined' }]} sort={f.sort} onChange={(sort) => setFilters({ sort })} />
      </div>

      <CardList
        rows={query.data?.referrals}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        placeholder={query.isPlaceholderData}
        error={query.error}
        onRetry={() => query.refetch()}
        empty={<EmptyState icon={<Users className="h-5 w-5" />} title="No referrals yet" description="When a friend books with a customer's referral link, it shows up here." />}
        render={(r) => {
          const b = r.qualifyingBooking ?? r.firstBooking
          return (
            <div className={cn(ROW, 'grid items-center gap-x-6 gap-y-4 md:grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)_minmax(0,1fr)_auto]')}>
              {person(r.referrer, PERSON_TONES[0], 'Referred by')}
              <ChevronRight className="hidden h-5 w-5 text-slate-300 md:block" />
              {person(r.friend, PERSON_TONES[1], 'Friend')}
              <div className="min-w-0 text-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Status</p>
                <div className="mt-1 flex flex-wrap items-center gap-2"><StatusBadge status={r.status} map={REFERRAL_STATUS_BADGE} /></div>
                {r.status === 'REWARDED' && <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400">{r.referrerPoints} + {r.friendPoints} pts · {formatDateTime(r.rewardedAt!)}</p>}
                {r.status === 'REJECTED' && <p className="mt-1 text-[11.5px] text-rose-600 dark:text-rose-300">{r.rejectReason}{r.rejectedBy ? ` (${r.rejectedBy.name})` : ''}</p>}
                <p className="mt-1 text-[11.5px] text-slate-400">Joined {formatDateTime(r.createdAt)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {b && <Link to={`/bookings/${b.id}`} className="focus-ring rounded-full bg-violet-50 px-3 py-1.5 font-mono text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-200">{b.bookingNumber}</Link>}
                {canAdjust && r.status === 'PENDING' && <Button size="sm" variant="ghost" className="!rounded-full" leftIcon={<Ban className="h-4 w-4" />} onClick={() => { setTarget(r); setReason('') }}>Reject</Button>}
              </div>
            </div>
          )
        }}
      />
      <div className="empty:hidden [&>div]:border-t-0 [&>div]:px-1"><Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} /></div>

      <Modal open={Boolean(target)} onOpenChange={(o) => !o && setTarget(null)} icon={<Ban />} tone="rose" title="Reject this referral?"
        description={target ? `${target.friend.name || target.friend.mobile}, referred by ${target.referrer.name || target.referrer.mobile}. Neither gets referral points.` : undefined}
        footer={<>
          <Button variant="secondary" onClick={() => setTarget(null)} disabled={reject.isPending}>Cancel</Button>
          <Button variant="danger" onClick={doReject} loading={reject.isPending} disabled={reason.trim().length < 3}>Reject referral</Button>
        </>}>
        <FormField label="Reason" required hint="e.g. Same person with two numbers">
          {(fp) => <Input {...fp} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />}
        </FormField>
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------- activity

function ActivityTab() {
  const [f, setFilters, reset] = useUrlFilters({ page: 1, type: '', search: '', sort: '-createdAt' })
  const query = useRewardActivity({ page: f.page, limit: 25, sort: f.sort, type: (f.type || undefined) as RewardType | undefined, search: f.search || undefined })
  return (
    <div className="space-y-4">
      <div className={cn(PANEL, FILTER_LOOK)}>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Customer name or mobile" />
          <div className="w-56"><Select aria-label="Type" value={f.type} onChange={(e) => setFilters({ type: e.target.value })} placeholder="Every change" options={Object.entries(REWARD_TYPE_LABELS).map(([value, label]) => ({ value, label }))} /></div>
          {(f.search || f.type) && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        <SortPills sorts={[{ field: 'createdAt', label: 'When' }, { field: 'points', label: 'Points' }]} sort={f.sort} onChange={(sort) => setFilters({ sort })} />
      </div>

      {(() => {
        if (query.error) return <ErrorState error={query.error} retry={() => query.refetch()} />
        if (query.isLoading) return <Skeleton className="h-64 !rounded-[28px]" />
        const entries = query.data?.entries ?? []
        if (!entries.length) return <EmptyState icon={<History className="h-5 w-5" />} title="No points activity yet" />
        // one feed, grouped by day, newest first as the server sorts
        const groups: Array<{ day: string; items: ActivityEntry[] }> = []
        entries.forEach((e) => {
          const day = format(new Date(e.createdAt), 'yyyy-MM-dd')
          const g = groups.find((x) => x.day === day)
          g ? g.items.push(e) : groups.push({ day, items: [e] })
        })
        return (
          <div className={cn('rounded-[28px] bg-white p-5 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none sm:p-7', query.isPlaceholderData && 'opacity-60')}>
            <div className="mb-6 grid grid-cols-2 gap-4 sm:max-w-md">
              {([['Earned on this page', entries.filter((e) => e.points > 0).reduce((n, e) => n + e.points, 0), 'text-emerald-600 dark:text-emerald-400'], ['Spent on this page', entries.filter((e) => e.points < 0).reduce((n, e) => n + e.points, 0), 'text-rose-600 dark:text-rose-400']] as const).map(([label, n, tone]) => (
                <div key={label}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                  <p className={cn('mt-1 font-display text-3xl font-bold tabular-nums', tone)}>{pts(n)}</p>
                </div>
              ))}
            </div>
            <div className="space-y-8">
              {groups.map((g) => {
                const net = g.items.reduce((n, e) => n + e.points, 0)
                return (
                  <section key={g.day}>
                    <header className="mb-4 flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-300">{format(parseISO(g.day), 'EEE, d MMM yyyy')}</h3>
                      <span className={cn('text-xs font-semibold tabular-nums', net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>net {pts(net)}</span>
                    </header>
                    <ol className="relative space-y-5">
                      <span aria-hidden="true" className="absolute bottom-3 left-[19px] top-3 w-0.5 rounded-full bg-zinc-100 dark:bg-white/10" />
                      {g.items.map((e) => {
                        const gain = e.points > 0
                        const detail = [e.note, e.by && `by ${e.by.name}`].filter(Boolean).join(' · ')
                        return (
                          <li key={e.id} className="relative flex items-start gap-4">
                            <span className={cn('relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white dark:ring-[#12172a]', gain ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white')}>
                              {gain ? <ArrowUp className="h-[18px] w-[18px]" /> : <ArrowDown className="h-[18px] w-[18px]" />}
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                                <p className="font-display text-[15px] font-bold text-[#0f172b] dark:text-white">{REWARD_TYPE_LABELS[e.type] ?? e.label}</p>
                                <p className={cn('font-display text-xl font-bold tabular-nums', gain ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{pts(e.points)}</p>
                              </div>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                                {e.customer
                                  ? <Link to={`/rewards?tab=customer&mobile=${e.customer.mobile}`} className="font-semibold text-violet-700 hover:underline dark:text-violet-300">{e.customer.name || e.customer.mobile}</Link>
                                  : <span>—</span>}
                                {e.customer?.name && <span className="tabular-nums">{e.customer.mobile}</span>}
                                <span aria-hidden="true">·</span>
                                <span>{format(new Date(e.createdAt), 'h:mm a')}</span>
                              </p>
                              {detail && <p className="mt-1 font-mono text-[11px] text-slate-400">{detail}</p>}
                            </div>
                          </li>
                        )
                      })}
                    </ol>
                  </section>
                )
              })}
            </div>
          </div>
        )
      })()}
      <div className="empty:hidden [&>div]:border-t-0 [&>div]:px-1"><Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} /></div>
    </div>
  )
}

// ---------------------------------------------------------------- page

/** Admin → BOB Points: a customer's points, referrals, and every change to points. */
export default function RewardsPage() {
  const { can } = useAuth()
  const canAdjust = can(PERMISSIONS.REWARDS_ADJUST)
  const [f, setFilters] = useUrlFilters({ tab: 'customer', mobile: '' })
  const viewing = f.tab === 'customer' && MOBILE_RE.test(f.mobile)
  return (
    <>
      <PageHeader title="BOB Points" description="Customer points, referrals and every change. Rules (point value, points per booking, referral points) are in Settings → BOB Points." />
      <Tabs
        value={f.tab}
        onValueChange={(tab) => setFilters({ tab })}
        actions={viewing ? <Button variant="secondary" size="sm" className="!rounded-full !border-0 !bg-white !px-4 !text-slate-700 !shadow-[0_2px_8px_-2px_rgba(20,19,24,0.12)] hover:!bg-zinc-50 dark:!bg-[#181e34] dark:!text-slate-200 dark:!shadow-none" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => setFilters({ mobile: '' })}>Back</Button> : undefined}
        items={[
          { value: 'customer', label: 'Customer', content: <CustomerTab canAdjust={canAdjust} /> },
          { value: 'referrals', label: 'Referrals', content: <ReferralsTab canAdjust={canAdjust} /> },
          { value: 'activity', label: 'Activity', content: <ActivityTab /> },
        ]}
      />
    </>
  )
}
