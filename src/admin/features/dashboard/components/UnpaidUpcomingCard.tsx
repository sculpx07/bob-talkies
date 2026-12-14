import { useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { motion } from 'framer-motion'
import { ChevronRight, Wallet } from 'lucide-react'
import { EmptyState, ErrorState, Skeleton } from '@/admin/components/ui'
import type { UnpaidBooking } from '@/admin/features/reports/types'
import { formatTime } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'

interface UnpaidUpcomingCardProps {
  bookings?: UnpaidBooking[]
  totalCount?: number
  totalAmountPaise?: number
  loading: boolean
  error: unknown
  onRetry: () => void
  className?: string
}

/** Confirmed upcoming bookings with remaining balance due, featuring a hero balance header and calendar tiles. */
export function UnpaidUpcomingCard({
  bookings,
  totalCount,
  totalAmountPaise,
  loading,
  error,
  onRetry,
  className,
}: UnpaidUpcomingCardProps) {
  const navigate = useNavigate()
  const rows = bookings ?? []

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-[30px] border border-zinc-200/75 bg-white p-6 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] dark:border-white/[0.08] dark:bg-[#12172a] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]',
        className,
      )}
    >
      <div>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#0f172b] dark:text-white">
              Upcoming with balance due
            </h2>
            <p className="mt-0.5 text-xs text-[#62748e] dark:text-slate-400">
              {loading
                ? 'Checking upcoming balances…'
                : `${totalCount ?? 0} confirmed booking${totalCount === 1 ? '' : 's'} still owing`}
            </p>
          </div>

          {!loading && totalAmountPaise !== undefined && totalAmountPaise > 0 && (
            <div className="text-right">
              <p className="font-display text-xl font-bold leading-none tracking-tight tabular-nums text-amber-600 dark:text-amber-400">
                {formatPaise(totalAmountPaise)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#62748e] dark:text-slate-400">
                total due
              </p>
            </div>
          )}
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
            icon={<Wallet className="h-5 w-5" />}
            title="Nothing to collect"
            description="Every upcoming booking is fully paid."
          />
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {rows.map((b, idx) => {
              const pct = b.totalPaise > 0 ? Math.min(100, Math.round((b.amountPaidPaise / b.totalPaise) * 100)) : 0
              const parsed = parseISO(b.date)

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
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#f1f3f8] text-center dark:bg-[#181e34]">
                      <span className="font-display text-sm font-bold leading-none tabular-nums text-[#0f172b] dark:text-white">
                        {format(parsed, 'd')}
                      </span>
                      <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[#62748e] dark:text-slate-400">
                        {format(parsed, 'MMM')}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#0f172b] dark:text-white">
                        {b.customer.name}
                        <span className="ml-2 text-xs font-normal text-[#62748e] dark:text-slate-400">
                          {formatTime(b.slotStart)} · {b.theatreName}
                        </span>
                      </p>

                      <div className="mt-1.5 flex items-center gap-2.5">
                        <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-[#f1f3f8] dark:bg-white/10">
                          <motion.div
                            className="h-full rounded-full bg-emerald-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                          />
                        </div>
                        <span className="truncate text-[11px] font-medium tabular-nums text-[#62748e] dark:text-slate-400">
                          {pct}% paid · {b.customer.mobile}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 text-right">
                    <div>
                      <p className="font-display text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                        {formatPaise(b.balanceDuePaise)}
                      </p>
                      <p className="text-[11px] tabular-nums text-[#62748e] dark:text-slate-400">
                        of {formatPaise(b.totalPaise)}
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
    </div>
  )
}
