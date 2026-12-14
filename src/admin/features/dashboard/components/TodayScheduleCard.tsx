import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, CalendarDays, ChevronRight, Phone, Users, Wallet } from 'lucide-react'
import { EmptyState, ErrorState, Skeleton } from '@/admin/components/ui'
import { BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '@/admin/features/bookings/constants'
import type { BookingListItem } from '@/admin/features/bookings/types'
import { formatTime } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'

interface TodayScheduleCardProps {
  rows: BookingListItem[]
  loading: boolean
  error: unknown
  onRetry: () => void
  className?: string
}

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'BT'
  return parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

const statusPillClass = {
  brand: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  neutral: 'bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-slate-300',
  info: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
} as const

const statusDotClass = {
  brand: 'bg-violet-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  neutral: 'bg-zinc-400',
  info: 'bg-sky-500',
} as const

const paymentPillClass = {
  paid: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  partially_paid: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  unpaid: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
} as const

/** Today's slots as a timeline: time rail on the left, booking cards on the right, summary tiles below. */
export function TodayScheduleCard({ rows, loading, error, onRetry, className }: TodayScheduleCardProps) {
  const navigate = useNavigate()
  const totalGuests = rows.reduce((sum, r) => sum + r.guests, 0)
  const totalDuePaise = rows.reduce((sum, r) => sum + r.balanceDuePaise, 0)

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-[28px] border border-zinc-200/75 bg-white p-6 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] dark:border-white/[0.08] dark:bg-[#12172a] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]',
        className,
      )}
    >
      <div>
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#7c3aed,#4f46e5)] text-white shadow-[0_8px_18px_-6px_rgba(79,70,229,0.55)]">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold leading-tight tracking-tight text-[#0f172b] dark:text-white">
                Today&apos;s schedule
              </h2>
              <p className="mt-0.5 truncate text-xs text-[#62748e] dark:text-slate-400">
                {loading ? 'Loading today’s bookings…' : `${rows.length} booking${rows.length === 1 ? '' : 's'} holding a slot today`}
              </p>
            </div>
          </div>

          <Link
            to="/bookings"
            className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0f172b] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1e293b] dark:bg-white dark:text-[#0f172b] dark:hover:bg-slate-200"
          >
            All bookings <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <ErrorState error={error} retry={onRetry} />
        ) : loading && !rows.length ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="No bookings today"
            description="New bookings will appear here automatically."
          />
        ) : (
          <ol className="space-y-3">
            {rows.map((b, idx) => {
              const bookingMeta = BOOKING_STATUS_BADGE[b.status] ?? { label: b.status, tone: 'neutral' as const }
              const paymentMeta = PAYMENT_STATUS_BADGE[b.paymentStatus] ?? { label: b.paymentStatus, tone: 'neutral' as const }
              const last = idx === rows.length - 1

              return (
                <motion.li
                  key={b.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(idx * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
                  className="flex gap-3"
                >
                  {/* time rail */}
                  <div className="flex w-[64px] shrink-0 flex-col items-center">
                    <p className="font-display text-[13px] font-bold tabular-nums leading-none text-[#0f172b] dark:text-white">
                      {formatTime(b.slotStart)}
                    </p>
                    <p className="mt-1 text-[10.5px] tabular-nums text-[#62748e] dark:text-slate-400">{formatTime(b.slotEnd)}</p>
                    <span className="mt-2 h-2.5 w-2.5 rounded-full bg-violet-600 ring-4 ring-violet-100 dark:bg-violet-400 dark:ring-violet-500/20" aria-hidden="true" />
                    {!last && <span className="mt-1 w-px flex-1 bg-zinc-200 dark:bg-white/10" aria-hidden="true" />}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/bookings/${b.id}`)}
                    className="focus-ring group flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl bg-[#f7f8fc] px-4 py-3.5 text-left ring-1 ring-zinc-200/60 transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_10px_24px_-14px_rgba(79,70,229,0.45)] hover:ring-violet-200 dark:bg-[#181e34] dark:ring-white/[0.06] dark:hover:bg-[#1d2440] dark:hover:ring-violet-400/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white font-display text-xs font-bold text-violet-700 ring-1 ring-inset ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30">
                        {initials(b.customer.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="truncate text-sm font-semibold text-[#0f172b] dark:text-white">{b.customer.name}</p>
                          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold', statusPillClass[bookingMeta.tone])}>
                            <span className={cn('h-1.5 w-1.5 rounded-full', statusDotClass[bookingMeta.tone])} aria-hidden="true" />
                            {bookingMeta.label}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#62748e] dark:text-slate-400">
                          <span className="rounded-md bg-white px-1.5 py-0.5 font-medium text-[#334155] ring-1 ring-zinc-200/70 dark:bg-white/[0.06] dark:text-slate-200 dark:ring-white/10">
                            {b.theatreName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" aria-hidden="true" />
                            {b.guests} guest{b.guests === 1 ? '' : 's'}
                          </span>
                          <span className="hidden items-center gap-1 sm:inline-flex">
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            {b.customer.mobile}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="flex flex-col items-end gap-1">
                        <p className="font-display text-sm font-bold tabular-nums text-[#0f172b] dark:text-white">
                          {formatPaise(b.balanceDuePaise)}
                        </p>
                        <span className={cn('rounded-full px-2 py-0.5 text-[10.5px] font-semibold', paymentPillClass[b.paymentStatus])}>
                          {paymentMeta.label}
                        </span>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-600 dark:text-slate-600 dark:group-hover:text-violet-400"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </motion.li>
              )
            })}
          </ol>
        )}
      </div>

      {!loading && !error && rows.length > 0 && (
        <div className="mt-6 grid grid-cols-1 divide-y divide-zinc-200/70 overflow-hidden rounded-2xl bg-[#f7f8fc] ring-1 ring-zinc-200/60 dark:divide-white/[0.06] dark:bg-[#181e34] dark:ring-white/[0.06] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3.5 px-5 py-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white shadow-[0_8px_18px_-8px_rgba(124,58,237,0.7)]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[#62748e] dark:text-slate-400">Guests today</p>
              <p className="font-display text-2xl font-bold leading-tight tabular-nums text-[#0f172b] dark:text-white">{totalGuests}</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5 px-5 py-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-[0_8px_18px_-8px_rgba(245,158,11,0.8)]">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[#62748e] dark:text-slate-400">Balance remaining</p>
              <p className="font-display text-2xl font-bold leading-tight tabular-nums text-[#0f172b] dark:text-white">{formatPaise(totalDuePaise)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
