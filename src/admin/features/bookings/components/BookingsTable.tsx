import { useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { ArrowDown, ArrowUp, CalendarDays, ChevronRight, Users } from 'lucide-react'
import { Button, DatePicker, EmptyState, ErrorState, Pagination, SearchInput, Select, Skeleton, StatusBadge } from '@/admin/components/ui'
import { TheatreSelect } from '@/admin/features/theatres/components/TheatreSelect'
import { occasionLabel } from '@/admin/constants/catalog'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate, formatTime, timeAgo } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { useBookings } from '../api'
import { BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE, SOURCE_LABELS, STATUS_FILTER_OPTIONS } from '../constants'
import type { BookingListItem, BookingSource, PaymentStatus } from '../types'

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts.length ? parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase() : 'BT'
}

/** sort choices shown as pills; each field toggles between newest/ascending */
const SORTS: { field: string; label: string }[] = [
  { field: 'createdAt', label: 'Booked' },
  { field: 'date', label: 'Event date' },
  { field: 'totalPaise', label: 'Amount' },
]

/** the filter controls share one look: soft rounded fields with no outline */
const FILTER_LOOK = [
  '[&_input]:rounded-full [&_input]:border-0 [&_input]:bg-zinc-100 [&_input]:shadow-none [&_input]:text-[13px]',
  '[&_.field]:rounded-full [&_.field]:border-0 [&_.field]:bg-zinc-100 [&_.field]:shadow-none [&_.field]:text-[13px]',
  '[&_button]:rounded-full',
  'dark:[&_.field]:bg-[#181e34] dark:[&_.field]:border-0',
].join(' ')

function BookingRow({ b, onOpen }: { b: BookingListItem; onOpen: () => void }) {
  const day = parseISO(b.date)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="focus-ring group grid w-full items-center gap-x-6 gap-y-4 rounded-[28px] bg-white px-5 py-4 text-left shadow-[0_1px_2px_rgba(20,19,24,0.04),0_14px_32px_-24px_rgba(79,70,229,0.35)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(20,19,24,0.04),0_22px_44px_-22px_rgba(79,70,229,0.5)] dark:bg-[#12172a] dark:shadow-none dark:hover:bg-[#161c33] md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_auto_auto] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_auto_auto_auto_1rem]"
    >
      {/* who */}
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8b5cf6,#4f46e5)] font-display text-sm font-bold text-white shadow-[0_0_0_4px_rgba(124,58,237,0.12)]">
          {initials(b.customer.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{b.customer.name}</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{b.customer.mobile}{b.occasion ? ` · ${occasionLabel(b.occasion)}` : ''}</p>
          <p className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
            <span className="rounded-full bg-violet-50 px-2 py-0.5 font-mono font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">{b.bookingNumber}</span>
            <span className="truncate">{SOURCE_LABELS[b.source]} · {timeAgo(b.createdAt)}</span>
          </p>
        </div>
      </div>

      {/* when: a small calendar tile, then the date, time and theatre */}
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-slate-50 leading-none dark:bg-white/[0.06]">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-300">{format(day, 'MMM')}</span>
          <span className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">{format(day, 'd')}</span>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{formatDate(b.date)}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{formatTime(b.slotStart)} · {b.theatreName}</p>
        </div>
      </div>

      <span className="hidden items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-slate-700 dark:bg-white/[0.06] dark:text-slate-200 lg:inline-flex">
        <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        {b.guests}
      </span>

      <div className="flex items-center gap-2 md:justify-end"><StatusBadge status={b.status} map={BOOKING_STATUS_BADGE} /></div>

      {/* money */}
      <div className="flex flex-col items-start gap-1 tabular-nums md:items-end">
        <span className="font-display text-lg font-bold leading-none text-slate-900 dark:text-white">{formatPaise(b.totalPaise)}</span>
        {b.balanceDuePaise > 0 && <span className="text-xs font-medium text-amber-600 dark:text-amber-400">{formatPaise(b.balanceDuePaise)} due</span>}
        <StatusBadge status={b.paymentStatus} map={PAYMENT_STATUS_BADGE} />
      </div>

      <ChevronRight className="hidden h-4 w-4 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-600 dark:text-slate-600 lg:block" aria-hidden="true" />
    </button>
  )
}

const PAYMENT_OPTIONS = Object.entries(PAYMENT_STATUS_BADGE).map(([value, v]) => ({ value, label: v.label }))
const SOURCE_OPTIONS = Object.entries(SOURCE_LABELS).map(([value, label]) => ({ value, label }))

/** Filterable booking list; every filter lives in the URL. */
export function BookingsTable() {
  const navigate = useNavigate()
  const [f, setFilters, reset] = useUrlFilters({
    page: 1, search: '', status: '', theatre: '', from: '', to: '', payment: '', source: '', sort: '-createdAt',
  })
  const statuses = STATUS_FILTER_OPTIONS.find((o) => o.value === f.status)?.statuses

  const query = useBookings({
    page: f.page,
    limit: 25,
    sort: f.sort,
    search: f.search || undefined,
    status: statuses,
    theatre: f.theatre || undefined,
    from: f.from || undefined,
    to: f.to || undefined,
    paymentStatus: (f.payment || undefined) as PaymentStatus | undefined,
    source: (f.source || undefined) as BookingSource | undefined,
  })

  const hasFilters = Boolean(f.search || f.status || f.theatre || f.from || f.to || f.payment || f.source)

  const sortField = f.sort.replace(/^-/, '')
  const sortDesc = f.sort.startsWith('-')
  const toggleSort = (field: string) => setFilters({ sort: sortField === field && !sortDesc ? `-${field}` : field })
  const rows = query.data?.bookings
  const busy = query.isLoading || query.isPlaceholderData

  return (
    <div className="space-y-4">
      {/* filters */}
      <div className={cn('rounded-[24px] bg-white p-4 ring-1 ring-zinc-200/70 dark:bg-[#12172a] dark:ring-white/[0.08]', FILTER_LOOK)}>
        {/* row 1: search, status, theatre and the date range beside it */}
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Booking no., name, mobile, email" className="min-w-[14rem] flex-1 sm:w-auto" />
          <div className="w-40"><Select aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_FILTER_OPTIONS} /></div>
          <div className="w-40"><TheatreSelect value={f.theatre} onChange={(theatre) => setFilters({ theatre })} allLabel="All theatres" /></div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="w-36"><DatePicker className="!w-36" aria-label="From date" placeholder="From date" value={f.from} max={f.to || undefined} onChange={(from) => setFilters({ from })} /></div>
            <span className="text-slate-400">–</span>
            <div className="w-36"><DatePicker className="!w-36" aria-label="To date" placeholder="To date" value={f.to} min={f.from || undefined} onChange={(to) => setFilters({ to })} /></div>
          </div>
        </div>
        {/* row 2: the rest */}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="w-44"><Select aria-label="Payment" value={f.payment} onChange={(e) => setFilters({ payment: e.target.value })} placeholder="Any payment" options={PAYMENT_OPTIONS} /></div>
          <div className="w-44"><Select aria-label="Source" value={f.source} onChange={(e) => setFilters({ source: e.target.value })} placeholder="Any source" options={SOURCE_OPTIONS} /></div>
          <div className="flex flex-wrap items-center gap-1 sm:ml-3">
            <span className="mr-0.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Sort by</span>
            {SORTS.map(({ field, label }) => {
              const active = sortField === field
              return (
                <button
                  key={field}
                  type="button"
                  onClick={() => toggleSort(field)}
                  aria-pressed={active}
                  className={cn(
                    'focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors',
                    active ? 'bg-white text-violet-700 shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)] ring-1 ring-zinc-200/70 dark:bg-[#2a3354] dark:text-white dark:ring-0 dark:shadow-none' : 'bg-zinc-100 text-slate-600 hover:text-violet-700 dark:bg-[#181e34] dark:text-slate-300 dark:hover:text-white',
                  )}
                >
                  {label}
                  {active && (sortDesc ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />)}
                </button>
              )
            })}
          </div>
          {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>

      </div>

      {/* bookings */}
      {query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : busy && !rows?.length ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>
      ) : rows && rows.length === 0 ? (
        hasFilters
          ? <EmptyState title="No bookings match" action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />
          : <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="No bookings yet" />
      ) : (
        <ul className={cn('space-y-4', busy && 'opacity-60')}>
          {rows?.map((b) => (
            <li key={b.id}><BookingRow b={b} onOpen={() => navigate(`/bookings/${b.id}`)} /></li>
          ))}
        </ul>
      )}

      <div className="empty:hidden [&>div]:border-t-0 [&>div]:px-1">
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </div>
    </div>
  )
}
