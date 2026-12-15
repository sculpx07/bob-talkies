import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { ArrowDown, ArrowLeft, ArrowUp, Ban, ChevronRight, Gift, History, Hourglass, Star, Users } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  AnimatedNumber, Badge, Button, EmptyState, ErrorState, FormField, Input, LoadingBlock, Modal, Pagination, SearchInput, Select, Skeleton, StatCard, StatusBadge, Tabs, useToast,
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

/** points at or above this get the deep-violet pass: the customers worth a second look */
const TOP_POINTS = 500

/** one segment per booking (scaled down past 12): filled = completed, open = still to come */
function BookingSegments({ done, total }: { done: number; total: number }) {
  // always six segments, so every card's bar looks the same; filled in proportion to the bookings done
  const n = 6
  const filled = total > 0 ? (done >= total ? n : Math.min(n - 1, Math.ceil((done / total) * n))) : 0
  return (
    <div className="flex gap-1.5" role="img" aria-label={`${done} of ${total} bookings completed`}>
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          style={{ transitionDelay: `${i * 25}ms` }}
          className={cn('h-2 flex-1 rounded-full transition-colors duration-500', i < filled ? 'bg-violet-600 dark:bg-violet-400' : 'bg-slate-200/80 dark:bg-white/10')}
        />
      ))}
    </div>
  )
}

function CustomerRow({ c, onOpen }: { c: RewardsCustomerRow; onOpen: () => void }) {
  const pending = c.pending.bookingPoints + c.pending.referralPoints
  const pendingNote = [
    c.pending.awaitingBookings > 0 && `${c.pending.awaitingBookings} booking${c.pending.awaitingBookings === 1 ? '' : 's'} to complete`,
    c.pending.referralPoints > 0 && `${c.pending.referralPoints} referral`,
  ].filter(Boolean).join(' · ')
  const top = c.balance >= TOP_POINTS
  const active = c.balance > 0
  const left = Math.max(0, c.bookings - c.completed)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="focus-ring group relative flex h-full w-full flex-col rounded-[18px] bg-white p-5 text-left shadow-[0_1px_2px_rgba(20,19,24,0.05),0_8px_24px_-18px_rgba(20,19,24,0.25)] transition-transform duration-300 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgba(20,19,24,0.05),0_24px_44px_-22px_rgba(76,29,149,0.5)] dark:bg-[#12172a] dark:shadow-none"
    >
      {/* identity */}
      <div className="flex items-center gap-3.5">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-display text-[15px] font-semibold tracking-wide text-white dark:bg-white/10">
          {initials(c.name)}
          <span aria-hidden="true" className={cn('absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-[#12172a]', c.customerId ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600')} title={c.customerId ? 'Has a website login' : 'No website login yet'} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <span className="truncate font-display text-base font-semibold leading-tight tracking-tight text-slate-900 dark:text-white">{c.name || 'No name'}</span>
            {c.regular && <span className="shrink-0 rounded border border-emerald-200 px-1.5 py-px text-[9.5px] font-bold uppercase tracking-wider text-emerald-600 dark:border-emerald-400/30 dark:text-emerald-300">Regular</span>}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums tracking-wide">{c.mobile}</span>
            <span aria-hidden="true">·</span>
            <span>{c.customerId ? 'Website login' : 'No login yet'}</span>
          </p>
        </div>
      </div>

      {/* ticket: points on the main part, value on the stub, pending below the tear line */}
      <div className={cn(
        'relative mt-5 overflow-hidden rounded-2xl',
        top
          ? 'bg-[#2b1857] text-white'
          : active
            ? 'bg-violet-50 text-slate-900 dark:bg-violet-500/10 dark:text-white'
            : 'bg-slate-50 text-slate-900 dark:bg-white/[0.04] dark:text-white',
      )}>
        <div className="relative grid grid-cols-[1fr_8rem]">
          <span aria-hidden="true" className={cn('pointer-events-none absolute inset-y-3 right-32 border-l-2 border-dashed', top ? 'border-white/25' : 'border-violet-300/70 dark:border-white/15')} />
          <span aria-hidden="true" className="pointer-events-none absolute -top-2 right-[calc(8rem-0.5rem)] h-4 w-4 translate-x-px rounded-full bg-white dark:bg-[#12172a]" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-2 right-[calc(8rem-0.5rem)] h-4 w-4 translate-x-px rounded-full bg-white dark:bg-[#12172a]" />
          <div className="min-w-0 px-5 py-4">
            <p className={cn('text-[10.5px] font-semibold uppercase tracking-[0.16em]', top ? 'text-violet-200/80' : 'text-slate-400')}>Loyalty points</p>
            <p className={cn('mt-2 font-display text-[44px] font-bold leading-none tabular-nums tracking-tight', !active && 'text-slate-300 dark:text-slate-600')}><AnimatedNumber value={c.balance} /></p>
          </div>
          <div className="flex flex-col justify-center px-4 py-4 text-right">
            <p className={cn('text-[10.5px] font-semibold uppercase tracking-[0.16em]', top ? 'text-violet-200/80' : 'text-slate-400')}>Worth</p>
            <p className={cn('mt-2 font-display text-xl font-semibold tabular-nums', top ? 'text-white' : active ? 'text-violet-700 dark:text-violet-300' : 'text-slate-300 dark:text-slate-600')}><AnimatedNumber value={formatPaise(c.valuePaise)} /></p>
          </div>
        </div>
        {/* horizontal tear line with side notches */}
        <div className="relative">
          <span aria-hidden="true" className={cn('absolute inset-x-4 top-0 border-t-2 border-dashed', top ? 'border-white/25' : 'border-violet-300/70 dark:border-white/15')} />
          <span aria-hidden="true" className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-white dark:bg-[#12172a]" />
          <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-white dark:bg-[#12172a]" />
          <div className="flex items-center justify-between gap-3 px-5 py-3 text-xs">
            {pending > 0 ? (
              <>
                <span className={cn('font-semibold tabular-nums', top ? 'text-amber-300' : 'text-amber-600 dark:text-amber-300')}>+{pending.toLocaleString('en-IN')} pts pending</span>
                <span className={cn('truncate', top ? 'text-violet-200/80' : 'text-slate-500 dark:text-slate-400')}>{pendingNote}</span>
              </>
            ) : (
              <span className={top ? 'text-violet-200/70' : 'text-slate-400'}>Nothing pending</span>
            )}
          </div>
        </div>
      </div>

      {/* bookings */}
      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">Bookings</p>
          <p className="mt-1 font-display text-2xl font-semibold leading-none tabular-nums text-slate-900 dark:text-white">
            {c.completed}<span className="text-base font-medium text-slate-400"> / {c.bookings}</span>
          </p>
        </div>
        <p className="pb-0.5 text-xs text-slate-500 dark:text-slate-400">
          {c.bookings === 0 ? 'None yet' : left > 0 ? `${left} still to complete` : 'All completed'}
        </p>
      </div>
      <div className="mt-3">
        <BookingSegments done={c.completed} total={c.bookings} />
      </div>

      {/* footer */}
      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 py-2.5 pl-4 pr-2.5 dark:bg-white/[0.04]">
          <p className="min-w-0 leading-tight">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Last booking</span>
            <span className="mt-1 block truncate text-xs font-medium text-slate-700 dark:text-slate-200">{c.lastBookingAt ? formatDateTime(c.lastBookingAt) : 'No bookings yet'}</span>
          </p>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-violet-700 shadow-sm ring-1 ring-slate-200 transition-transform duration-300 group-hover:bg-violet-600 group-hover:text-white group-hover:ring-violet-600 dark:bg-white/10 dark:text-violet-200 dark:ring-white/10 dark:group-hover:bg-violet-500">
            Open <ChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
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
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-[23rem] !rounded-[18px]" />)}</div>
      ) : !rows?.length ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title={f.search || f.show ? 'No customers match' : 'No customers yet'} description="Customers appear after their first booking or website sign-in." />
      ) : (
        <ul className={cn('grid gap-5 md:grid-cols-2 xl:grid-cols-3', query.isPlaceholderData && 'opacity-60')}>
          {rows.map((c) => <li key={c.mobile} className="min-w-0"><CustomerRow c={c} onOpen={() => onOpen(c.mobile)} /></li>)}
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

  return (
    <div className="space-y-4">

      {query.isLoading ? <LoadingBlock /> : query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : r && (
        <>
          {!r.enabled && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">BOB Points are switched off in Settings: nothing is earned or spent right now.</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Balance" value={`${r.balance.toLocaleString('en-IN')} pts`} icon={<Star />} tone="brand" hint={`Worth ${formatPaise(r.valuePaise)}${r.upcomingPoints ? ` · +${r.upcomingPoints} on the way` : ''}`} />
            <StatCard label="Referrals" value={`${r.referral.rewarded} rewarded`} icon={<Users />} tone="info" hint={`${r.referral.invited} invited${r.referral.code ? ` · code ${r.referral.code}` : ''}`} />
            <StatCard label="Completed bookings" value={String(r.repeatGuest.completedBookings)} icon={<Gift />} tone={r.repeatGuest.active ? 'success' : 'warning'} hint={r.repeatGuest.active ? 'Regular customer' : `Regular after ${r.repeatGuest.needed}`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-white p-5 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 font-display text-base font-semibold text-white dark:bg-white/10">{initials(r.customer.name || r.customer.mobile)}</span>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-semibold leading-6 text-slate-900 dark:text-white">{r.customer.name || r.customer.mobile}</p>
                <p className="mt-0.5 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{r.customer.mobile}{r.customer.referredBy && <> · referred by {r.customer.referredBy.name || r.customer.referredBy.mobile}</>}{!r.customer.id && ' · no account yet (made when they first earn or sign in)'}</p>
              </div>
            </div>
            {canAdjust && <Button size="sm" variant="secondary" onClick={() => setAdjusting(true)}>Adjust points</Button>}
          </div>
          {r.history.length === 0 ? (
            <EmptyState icon={<History className="h-5 w-5" />} title="No points yet" />
          ) : (
            <ul className="space-y-4">
              {r.history.map((e) => {
                const gain = e.points > 0
                const detail = [e.note, e.by && `by ${e.by.name}`].filter(Boolean).join(' · ')
                return (
                  <li key={e.id} className="relative flex overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(20,19,24,0.05),0_8px_24px_-18px_rgba(20,19,24,0.25)] transition-transform duration-300 hover:-translate-y-0.5 dark:bg-[#12172a] dark:shadow-none">
                    <div className={cn('relative flex w-32 shrink-0 flex-col justify-center px-5 py-4 sm:w-40', gain ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-rose-50 dark:bg-rose-500/10')}>
                      <p className={cn('font-display text-2xl font-bold leading-none tabular-nums', gain ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>{pts(e.points)}</p>
                      <p className={cn('mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em]', gain ? 'text-emerald-600/70 dark:text-emerald-300/70' : 'text-rose-600/70 dark:text-rose-300/70')}>{gain ? 'Earned' : 'Spent'}</p>
                      <span aria-hidden="true" className="absolute inset-y-3 right-0 border-l-2 border-dashed border-white/90 dark:border-white/15" />
                      <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
                      <span aria-hidden="true" className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
                    </div>
                    <div className="min-w-0 flex-1 px-6 py-5">
                      <p className="font-display text-[15px] font-semibold leading-6 text-slate-900 dark:text-white">{REWARD_TYPE_LABELS[e.type as RewardType] ?? e.label}</p>
                      <p className="mt-1 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{formatDateTime(e.createdAt)}</p>
                      {detail && <p className="mt-2 inline-block max-w-full truncate rounded-md bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-white/5 dark:text-slate-400">{detail}</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {r.history.length >= 30 && <p className="px-1 text-xs text-slate-500">Latest 30 changes. See Activity for everything.</p>}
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
          <div className={cn('space-y-8', query.isPlaceholderData && 'opacity-60')}>
            <div className="grid gap-4 sm:max-w-xl sm:grid-cols-2">
              {([['Earned on this page', entries.filter((e) => e.points > 0).reduce((n, e) => n + e.points, 0), 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'], ['Spent on this page', entries.filter((e) => e.points < 0).reduce((n, e) => n + e.points, 0), 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300']] as const).map(([label, n, tone]) => (
                <div key={label} className={cn('rounded-2xl px-5 py-4', tone)}>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] opacity-70">{label}</p>
                  <p className="mt-2 font-display text-[34px] font-bold leading-none tabular-nums tracking-tight"><AnimatedNumber value={pts(n)} /></p>
                </div>
              ))}
            </div>
            {groups.map((g) => {
              const net = g.items.reduce((n, e) => n + e.points, 0)
              return (
                <section key={g.day}>
                  <header className="mb-3 flex items-center gap-3">
                    <h3 className="font-display text-[13px] font-semibold text-slate-700 dark:text-slate-200">{format(parseISO(g.day), 'EEEE, d MMM yyyy')}</h3>
                    <span className={cn('ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums', net >= 0 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300')}>net {pts(net)}</span>
                  </header>
                  <ul className="space-y-4">
                    {g.items.map((e) => {
                      const gain = e.points > 0
                      const detail = [e.note, e.by && `by ${e.by.name}`].filter(Boolean).join(' · ')
                      return (
                        <li key={e.id} className="group relative flex overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(20,19,24,0.05),0_8px_24px_-18px_rgba(20,19,24,0.25)] transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(20,19,24,0.05),0_20px_36px_-22px_rgba(76,29,149,0.45)] dark:bg-[#12172a] dark:shadow-none">
                          {/* points stub, split off by a dashed tear line with notches */}
                          <div className={cn('relative flex w-32 shrink-0 flex-col justify-center px-5 py-4 sm:w-40', gain ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-rose-50 dark:bg-rose-500/10')}>
                            <p className={cn('font-display text-2xl font-bold leading-none tabular-nums', gain ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>{pts(e.points)}</p>
                            <p className={cn('mt-1.5 flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.14em]', gain ? 'text-emerald-600/70 dark:text-emerald-300/70' : 'text-rose-600/70 dark:text-rose-300/70')}>
                              {gain ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}{gain ? 'Earned' : 'Spent'}
                            </p>
                            <span aria-hidden="true" className="absolute inset-y-3 right-0 border-l-2 border-dashed border-white/90 dark:border-white/15" />
                            <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
                            <span aria-hidden="true" className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
                          </div>
                          <div className="min-w-0 flex-1 px-6 py-5">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                              <p className="font-display text-[15px] font-semibold leading-6 text-slate-900 dark:text-white">{REWARD_TYPE_LABELS[e.type] ?? e.label}</p>
                              <span className="text-xs tabular-nums text-slate-400">{format(new Date(e.createdAt), 'h:mm a')}</span>
                            </div>
                            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[13px] leading-6 text-slate-500 dark:text-slate-400">
                              {e.customer
                                ? <Link to={`/rewards?tab=customer&mobile=${e.customer.mobile}`} className="font-semibold text-violet-700 hover:underline dark:text-violet-300">{e.customer.name || e.customer.mobile}</Link>
                                : <span>—</span>}
                              {e.customer?.name && <span className="tabular-nums">{e.customer.mobile}</span>}
                            </p>
                            {detail && <p className="mt-3 inline-block max-w-full truncate rounded-md bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-white/5 dark:text-slate-400">{detail}</p>}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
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
