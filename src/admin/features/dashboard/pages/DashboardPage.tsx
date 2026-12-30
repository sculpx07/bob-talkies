import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlarmClock, ArrowRight, CalendarDays, IndianRupee, UserRound, Wallet } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { DataTable, EmptyState, Skeleton, StatusBadge, type Column } from '@/admin/components/ui'
import { useAuth, useCurrentUser } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE, isManualSource, onlineOffline } from '@/admin/features/bookings/constants'
import type { BookingListItem } from '@/admin/features/bookings/types'
import { useReportOverview, useReportSummary } from '@/admin/features/reports/api'
import type { ReportOverview, UnpaidBooking } from '@/admin/features/reports/types'
import { presetRange, shortDate } from '@/admin/features/reports/utils'
import { formatDate, formatTime, todayISO } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'
import { format, parseISO } from 'date-fns'
import { useBookingsOn, useLeadStats } from '../api'
import { useLeadCrmState } from '@/admin/features/leads/api'

const scheduleColumns: Column<BookingListItem>[] = [
  { key: 'time', header: 'Time', cell: (b) => <span className="inline-block rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-violet-700">{formatTime(b.slotStart)}</span>, className: 'w-28' },
  { key: 'theatre', header: 'Theatre', cell: (b) => b.theatreName },
  {
    key: 'customer',
    header: 'Customer',
    cell: (b) => (
      <div>
        <p className="font-medium text-slate-900">{b.customer.name}</p>
        <p className="text-xs text-slate-500">{b.customer.mobile}</p>
      </div>
    ),
  },
  { key: 'type', header: 'Booked', cell: (b) => (isManualSource(b.source) ? 'Offline' : 'Online'), hideOnMobile: true },
  { key: 'guests', header: 'Guests', cell: (b) => b.guests, align: 'right', hideOnMobile: true },
  { key: 'status', header: 'Status', cell: (b) => <StatusBadge status={b.status} map={BOOKING_STATUS_BADGE} /> },
  {
    key: 'due',
    header: 'Balance due',
    align: 'right',
    hideOnMobile: true,
    cell: (b) => (
      <div className="flex flex-col items-end gap-1">
        <span className="tabular-nums">{formatPaise(b.balanceDuePaise)}</span>
        <StatusBadge status={b.paymentStatus} map={PAYMENT_STATUS_BADGE} />
      </div>
    ),
  },
]

const unpaidColumns: Column<UnpaidBooking>[] = [
  {
    key: 'when',
    header: 'When',
    cell: (b) => (
      <div className="whitespace-nowrap">
        <p className="font-medium text-slate-900">{format(parseISO(b.date), 'EEE, d MMM')}</p>
        <p className="text-xs text-slate-500">{formatTime(b.slotStart)} · {b.theatreName}</p>
      </div>
    ),
  },
  {
    key: 'customer',
    header: 'Customer',
    cell: (b) => (
      <div>
        <p className="font-medium text-slate-900">{b.customer.name}</p>
        <p className="text-xs text-slate-500">{b.customer.mobile}</p>
      </div>
    ),
  },
  { key: 'paid', header: 'Paid', align: 'right', hideOnMobile: true, cell: (b) => <span className="tabular-nums text-slate-600">{formatPaise(b.amountPaidPaise)} / {formatPaise(b.totalPaise)}</span> },
  { key: 'due', header: 'Due', align: 'right', cell: (b) => <span className="font-semibold tabular-nums text-slate-900">{formatPaise(b.balanceDuePaise)}</span> },
]

/* ───────── Dashboard-scoped presentation components (UI only) ───────── */

/** Dashboard-only skin for the shared DataTable: no grey header band, airy rows, hairline dividers. */
const TABLE_SKIN = [
  '[&_thead]:bg-transparent [&_table]:divide-transparent',
  '[&_th]:border-b [&_th]:border-slate-100 [&_th]:px-7 [&_th]:py-3 [&_th]:text-[10px] [&_th]:font-medium [&_th]:tracking-[0.16em] [&_th]:text-slate-400',
  '[&_tbody]:bg-transparent [&_tbody]:divide-slate-100/80',
  '[&_td]:px-7 [&_td]:py-4',
].join(' ')

function CountPill({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-600">{children}</span>
}

/** Soft rounded card with a bold title, matching the stat cards. `flush` lets a table run edge to edge. */
function Section({ title, description, actions, children, className, flush }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  flush?: boolean
}) {
  return (
    <section className={cn('rounded-3xl border border-slate-200/70 bg-gradient-to-br from-white via-white to-slate-50/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)]', flush && 'overflow-hidden', className)}>
      <header className="flex flex-wrap items-start justify-between gap-3 px-7 pb-5 pt-6">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</h2>
          {description && <p className="mt-1 text-[13px] leading-5 text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      {flush ? <div className="border-t border-slate-100">{children}</div> : <div className="px-7 pb-7">{children}</div>}
    </section>
  )
}

type Tone = 'neutral' | 'brand' | 'warning' | 'success'

const TONE: Record<Tone, { card: string; icon: string; halo: string; link: string }> = {
  neutral: { card: 'to-slate-100/80 border-slate-200/70', icon: 'text-slate-500', halo: 'bg-slate-200/50', link: 'text-slate-700' },
  brand: { card: 'to-violet-100/70 border-violet-100', icon: 'text-violet-500', halo: 'bg-violet-200/40', link: 'text-violet-700' },
  warning: { card: 'to-orange-100/70 border-orange-100', icon: 'text-orange-500', halo: 'bg-orange-200/40', link: 'text-orange-700' },
  success: { card: 'to-emerald-100/70 border-emerald-100', icon: 'text-emerald-500', halo: 'bg-emerald-200/40', link: 'text-emerald-700' },
}

function KpiCell({ label, value, hint, icon, to, loading, tone = 'neutral' }: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  to?: string
  loading?: boolean
  tone?: Tone
}) {
  const t = TONE[tone]
  const body = (
    <div className={cn('group relative flex h-full items-center justify-between gap-4 overflow-hidden rounded-3xl border bg-gradient-to-r from-white via-white px-7 py-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200', t.card, to && 'hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-18px_rgba(15,23,42,0.25)]')}>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold tracking-tight text-slate-900">{label}</p>
        <div className="mt-3">
          {loading ? <Skeleton className="h-9 w-28" /> : <p className="text-[32px] font-semibold leading-none tracking-tight tabular-nums text-slate-900">{value}</p>}
        </div>
        {hint && <p className="mt-3 max-w-[22rem] text-[13px] leading-5 text-slate-500">{hint}</p>}
      </div>
      {icon && (
        <span className={cn('flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full', t.halo)}>
          <span className={cn('flex h-[60px] w-[60px] items-center justify-center rounded-full bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.15)] [&>svg]:h-6 [&>svg]:w-6', t.icon)}>{icon}</span>
        </span>
      )}
    </div>
  )
  return to ? <Link to={to} className="focus-ring block h-full rounded-3xl">{body}</Link> : body
}

/** Admin brand violet used for the revenue chart. */
const GOLD = '#7C3AED'
const SEG = 7 // px height of one chart segment
const SEG_GAP = 3

/** Revenue per day as stacked, segmented bars (pale at the base, rich at the top) with axis, gridlines and a hover / focus tooltip. */
function RevenueChart({ points, format: fmt, height = 176, ariaLabel }: {
  points: { label: string; value: number; details?: ReactNode }[]
  format: (value: number) => string
  height?: number
  ariaLabel: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(0, ...points.map((p) => p.value))
  const tickIdx = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])
  const hovered = active !== null ? points[active] : null
  const rightHalf = active !== null && active > (points.length - 1) / 2
  const grid = [0, 50, 100]

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <div className="flex gap-3">
        <div aria-hidden="true" className="relative w-16 shrink-0 text-right text-[11px] tabular-nums text-slate-400" style={{ height }}>
          {grid.map((g) => (
            <span key={g} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${g}%` }}>{max > 0 ? fmt(Math.round((max * g) / 100)) : g === 0 ? '0' : ''}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div role="img" aria-label={ariaLabel} className="relative flex items-end gap-[3px]" style={{ height }}>
            {grid.map((g) => (
              <div key={g} aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 border-t', g === 0 ? 'border-slate-200' : 'border-dashed border-slate-200/80')} style={{ bottom: `${g}%` }} />
            ))}
            {points.map((p, i) => {
              const px = max ? (p.value / max) * height : 0
              const n = p.value > 0 ? Math.max(1, Math.round(px / (SEG + SEG_GAP))) : 0
              return (
                <button
                  key={p.label + i}
                  type="button"
                  aria-label={`${p.label}: ${fmt(p.value)}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className={cn('relative z-[1] flex h-full min-w-0 flex-1 flex-col-reverse items-center rounded-md pb-px transition-colors focus:outline-none', active === i && 'bg-slate-100/80')}
                  style={{ gap: SEG_GAP }}
                >
                  {Array.from({ length: n }, (_, k) => (
                    <span key={k} className="block w-[70%] rounded-full" style={{ height: SEG, backgroundColor: GOLD, opacity: 0.28 + 0.72 * (n > 1 ? k / (n - 1) : 1) }} />
                  ))}
                </button>
              )
            })}
            {hovered && active !== null && (
              <div
                className={cn('pointer-events-none absolute top-2 z-10 w-max min-w-[10rem] rounded-xl border border-slate-100 bg-white px-3.5 py-3 text-xs shadow-[0_12px_32px_-8px_rgba(15,23,42,0.25)]', rightHalf ? '-translate-x-full' : '')}
                style={{ left: `calc(${((active + (rightHalf ? 0 : 1)) / points.length) * 100}% ${rightHalf ? '-' : '+'} 10px)` }}
              >
                <p className="text-[13px] font-semibold text-slate-900">{hovered.label}</p>
                <p className="mt-2 flex items-center justify-between gap-6 text-slate-600">
                  <span className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: GOLD }} />Revenue</span>
                  <span className="font-semibold tabular-nums text-slate-900">{fmt(hovered.value)}</span>
                </p>
                {hovered.details && <p className="mt-1.5 pl-5 text-slate-500">{hovered.details}</p>}
              </div>
            )}
          </div>
          <div className="relative mt-3 h-4 text-[11px] text-slate-500">
            {points.map((p, i) =>
              tickIdx.has(i) ? (
                <span
                  key={i}
                  className={cn('absolute whitespace-nowrap', i === 0 ? 'left-0' : i === points.length - 1 ? 'right-0' : '-translate-x-1/2')}
                  style={i !== 0 && i !== points.length - 1 ? { left: `${((i + 0.5) / points.length) * 100}%` } : undefined}
                >
                  {p.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Next 7 days: sold slots out of open slots, per day. */
function WeekStrip({ days }: { days: ReportOverview['nextDays'] }) {
  return (
    <ul className="grid grid-cols-4 gap-x-1 gap-y-2 sm:grid-cols-7">
      {days.map((d, i) => {
        const pct = d.occupancy
        const isToday = i === 0
        return (
          <li key={d.date}>
            <Link
              to={`/bookings?date=${d.date}`}
              className="focus-ring group block rounded-xl px-2 pb-3 pt-2 text-center transition-colors hover:bg-slate-50"
              aria-label={`${formatDate(d.date)}: ${d.bookings} of ${d.sellableSlots} slots booked, ${onlineOffline(d.onlineBookings, d.bookings)}`}
              title={onlineOffline(d.onlineBookings, d.bookings)}
            >
              <div className={cn('mx-auto mb-3 h-0.5 w-6 rounded-full', isToday ? 'bg-violet-600' : 'bg-transparent')} />
              <p className={cn('text-[11px] font-semibold uppercase tracking-[0.12em]', isToday ? 'text-violet-600' : 'text-slate-400')}>{isToday ? 'Today' : format(parseISO(d.date), 'EEE')}</p>
              <p className="mt-0.5 text-xs text-slate-400">{format(parseISO(d.date), 'd MMM')}</p>
              <p className={cn('mt-4 text-3xl font-semibold leading-none tabular-nums tracking-tight', isToday ? 'text-violet-600' : d.bookings ? 'text-slate-900' : 'text-slate-300')}>{d.bookings}</p>
              <p className="mt-1.5 text-xs text-slate-400">of {d.sellableSlots}</p>
              <div className="mx-auto mt-4 h-[3px] w-full max-w-[40px] overflow-hidden rounded-full bg-slate-100">
                <div className={cn('h-full rounded-full', pct >= 80 ? 'bg-violet-700' : 'bg-violet-400')} style={{ width: `${pct}%`, minWidth: d.bookings ? 4 : 0 }} />
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default function DashboardPage() {
  const user = useCurrentUser()
  const { can } = useAuth()
  const navigate = useNavigate()
  const today = todayISO()
  // panels backed by other sections show only when the role has them
  const seesBookings = can(PERMISSIONS.BOOKINGS_VIEW)
  const seesReports = can(PERMISSIONS.REPORTS_VIEW)
  const bookings = useBookingsOn(today, seesBookings)
  // the leads card is left out while leads are worked on in Sculpx CRM
  const crmManaged = useLeadCrmState().data ?? false
  const leads = useLeadStats()
  const overview = useReportOverview()
  const last30 = useReportSummary(presetRange('last30'), seesReports)

  const o = overview.data
  const todays = bookings.data?.bookings ?? []
  const firstName = user.name.split(' ')[0]

  return (
    <div className="mx-auto w-full max-w-[1400px] pb-10">
      {/* hides the page scrollbar while the dashboard is shown; scrolling still works */}
      <style>{'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}'}</style>

      <div className="[&>div]:mb-8 [&_h1]:text-[32px] [&_h1]:font-semibold [&_h1]:leading-tight [&_h1]:tracking-tight sm:[&_h1]:text-[36px] [&_p]:mt-2 [&_p]:text-sm [&_p]:text-slate-500">
        <PageHeader title={`Hello, ${firstName}`} description={formatDate(today)} />
      </div>

      <div className={cn('grid grid-cols-1 gap-5', crmManaged ? 'sm:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4')}>
        <KpiCell label="Bookings today" value={o?.today.bookings ?? 0} icon={<CalendarDays />} tone="brand" loading={overview.isLoading} to={seesBookings ? '/bookings' : undefined}
          hint={o && `${onlineOffline(o.today.onlineBookings, o.today.bookings)} · ${o.today.occupancy}% of ${o.today.sellableSlots} slots · ${o.today.guests} guests${o.activeHolds ? ` · ${o.activeHolds} on hold` : ''}`} />
        <KpiCell label="Collected today" value={formatPaise(o?.today.collectedPaise ?? 0)} icon={<Wallet />} tone="success" loading={overview.isLoading}
          hint="Payments recorded today" />
        <KpiCell label="Still to collect" value={formatPaise(o?.unpaidUpcoming.amountPaise ?? 0)} icon={<IndianRupee />} tone={o?.unpaidUpcoming.count ? 'warning' : 'neutral'} loading={overview.isLoading}
          hint={o && `${o.unpaidUpcoming.count} upcoming booking${o.unpaidUpcoming.count === 1 ? '' : 's'} with a balance`} />
        {!crmManaged && <KpiCell label="Open leads" value={leads.data?.open ?? 0} icon={leads.data?.dueFollowUps ? <AlarmClock /> : <UserRound />} tone={leads.data?.dueFollowUps ? 'warning' : 'neutral'} loading={leads.isLoading} to="/leads"
          hint={leads.data && `${leads.data.dueFollowUps} follow-up${leads.data.dueFollowUps === 1 ? '' : 's'} due · ${leads.data.unassignedOpen} not assigned`} />}
      </div>

      <div className={cn('mt-6 grid gap-6', seesReports && 'xl:grid-cols-2')}>
        <Section title="Next 7 days" description="Slots sold out of slots open, per day.">
          {o ? <WeekStrip days={o.nextDays} /> : <Skeleton className="h-28 w-full" />}
        </Section>
        {seesReports && (
          <Section
            title="Revenue, last 30 days"
            description={last30.data ? `${formatPaise(last30.data.totals.revenuePaise)} from ${last30.data.totals.bookings} bookings (${onlineOffline(last30.data.byType.online.bookings, last30.data.totals.bookings)})` : 'By celebration date'}
            actions={<Link to="/reports" className="focus-ring inline-flex items-center gap-1 rounded-md text-[13px] font-medium text-slate-700 transition-colors hover:text-violet-700">Reports <ArrowRight className="h-4 w-4" /></Link>}
          >
            <div className="pt-2">
              {last30.data ? (
                <RevenueChart
                  height={104}
                  ariaLabel="Revenue per day for the last 30 days"
                  format={formatPaise}
                  points={last30.data.daily.map((d) => ({ label: shortDate(d.date), value: d.revenuePaise, details: `${d.bookings} booking${d.bookings === 1 ? '' : 's'}${d.bookings ? ` (${onlineOffline(d.onlineBookings, d.bookings)})` : ''}` }))}
                />
              ) : <Skeleton className="h-36 w-full" />}
            </div>
          </Section>
        )}
      </div>

      {seesBookings && (
        <Section flush className="mt-6" title="Today's schedule" description="Every booking holding a slot today, earliest first." actions={bookings.data ? <CountPill>{todays.length} {todays.length === 1 ? 'booking' : 'bookings'}</CountPill> : undefined}>
          <div className={TABLE_SKIN}>
            <DataTable
              columns={scheduleColumns}
              rows={todays}
              rowKey={(b) => b.id}
              loading={bookings.isLoading}
              error={bookings.error}
              onRetry={() => bookings.refetch()}
              onRowClick={(b) => navigate(`/bookings/${b.id}`)}
              empty={<EmptyState icon={<CalendarDays className="h-5 w-5" />} title="No bookings today" description="New bookings will appear here automatically." />}
            />
          </div>
        </Section>
      )}

      <Section flush className="mt-6" title="Upcoming with balance due" description="Confirmed bookings that still owe money, soonest first." actions={o ? <CountPill>{o.unpaidUpcoming.count} pending</CountPill> : undefined}>
        <div className={TABLE_SKIN}>
          <DataTable
            columns={unpaidColumns}
            rows={o?.unpaidUpcoming.bookings}
            rowKey={(b) => b.id}
            loading={overview.isLoading}
            error={overview.error}
            onRetry={() => overview.refetch()}
            onRowClick={(b) => navigate(`/bookings/${b.id}`)}
            empty={<EmptyState icon={<Wallet className="h-5 w-5" />} title="Nothing to collect" description="Every upcoming booking is fully paid." />}
          />
        </div>
      </Section>
    </div>
  )
}
