import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, CalendarDays, ChevronRight } from 'lucide-react'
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

const statusDotClass = {
  brand: 'bg-violet-600 dark:bg-violet-400',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  neutral: 'bg-zinc-400',
  info: 'bg-sky-500',
} as const

const paymentTextClass = {
  paid: 'text-emerald-600 dark:text-emerald-400',
  partially_paid: 'text-amber-600 dark:text-amber-400',
  unpaid: 'text-red-600 dark:text-red-400',
} as const

/** Today's active slot schedule presented with customer monograms, inline status indicators, and live summary footer. */
export function TodayScheduleCard({ rows, loading, error, onRetry, className }: TodayScheduleCardProps) {
  const navigate = useNavigate()
  const totalGuests = rows.reduce((sum, r) => sum + r.guests, 0)
  const totalDuePaise = rows.reduce((sum, r) => sum + r.balanceDuePaise, 0)

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-[30px] border border-zinc-200/75 bg-white p-6 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] dark:border-white/[0.08] dark:bg-[#12172a] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]',
        className,
      )}
    >
      <div>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#0f172b] dark:text-white">
              Today&apos;s schedule
            </h2>
            <p className="mt-0.5 text-xs text-[#62748e] dark:text-slate-400">
              {loading ? 'Loading today’s bookings…' : `${rows.length} booking${rows.length === 1 ? '' : 's'} holding a slot today`}
            </p>
          </div>

          <Link
            to="/bookings"
            className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f1f3f8] px-3.5 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-[#e7eaf2] dark:bg-[#181e34] dark:text-violet-300 dark:ring-1 dark:ring-white/10 dark:hover:bg-[#222a46]"
          >
            All bookings <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <ErrorState error={error} retry={onRetry} />
        ) : loading && !rows.length ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="No bookings today"
            description="New bookings will appear here automatically."
          />
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {rows.map((b, idx) => {
              const bookingMeta = BOOKING_STATUS_BADGE[b.status] ?? { label: b.status, tone: 'neutral' as const }
              const paymentMeta = PAYMENT_STATUS_BADGE[b.paymentStatus] ?? { label: b.paymentStatus, tone: 'neutral' as const }

              return (
                <motion.button
                  key={b.id}
                  type="button"
                  onClick={() => navigate(`/bookings/${b.id}`)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(idx * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
                  className="focus-ring group -mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-2xl px-3 py-3.5 text-left transition-colors hover:bg-[#f4f5f8]/85 dark:hover:bg-white/[0.04]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-50 font-display text-xs font-bold text-violet-700 ring-1 ring-inset ring-violet-200/70 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30">
                      {initials(b.customer.name)}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <p className="truncate text-sm font-semibold text-[#0f172b] dark:text-white">
                          {b.customer.name}
                        </p>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#62748e] dark:text-slate-400">
                          <span className={cn('h-1.5 w-1.5 rounded-full', statusDotClass[bookingMeta.tone])} aria-hidden="true" />
                          {bookingMeta.label}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#62748e] dark:text-slate-400">
                        <span className="font-medium tabular-nums text-[#0f172b] dark:text-slate-200">
                          {formatTime(b.slotStart)} – {formatTime(b.slotEnd)}
                        </span>
                        {' · '}
                        {b.theatreName}
                        {' · '}
                        {b.guests} guest{b.guests === 1 ? '' : 's'}
                        <span className="hidden sm:inline"> · {b.customer.mobile}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5 text-right">
                    <div>
                      <p className="font-display text-sm font-bold tabular-nums text-[#0f172b] dark:text-white">
                        {formatPaise(b.balanceDuePaise)}
                      </p>
                      <p className={cn('text-[11px] font-medium', paymentTextClass[b.paymentStatus])}>
                        {paymentMeta.label}
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-600 dark:text-slate-600 dark:group-hover:text-violet-400"
                      aria-hidden="true"
                    />
                  </div>
                </motion.button>
              )
            })}
          </div>
        )}
      </div>

      {!loading && !error && rows.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-4 text-xs text-[#62748e] dark:border-white/[0.06] dark:text-slate-400">
          <span className="tabular-nums">
            <strong className="font-semibold text-[#0f172b] dark:text-white">{totalGuests}</strong> guests today
          </span>
          <span className="tabular-nums">
            <strong className="font-semibold text-[#0f172b] dark:text-white">{formatPaise(totalDuePaise)}</strong> balance remaining
          </span>
        </div>
      )}
    </div>
  )
}
