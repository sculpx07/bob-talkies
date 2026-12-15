import { useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { motion } from 'framer-motion'
import { ChevronRight, Phone, Wallet } from 'lucide-react'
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

/** Confirmed upcoming bookings with a balance: amber hero total, then one card per booking with a payment meter. */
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
  const showTotal = !loading && totalAmountPaise !== undefined && totalAmountPaise > 0

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-[28px] border border-zinc-200/75 bg-white p-6 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] dark:border-white/[0.08] dark:bg-[#12172a] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]',
        className,
      )}
    >
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#f59e0b,#ea580c)] text-white shadow-[0_8px_18px_-6px_rgba(234,88,12,0.5)]">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold leading-tight tracking-tight text-[#0f172b] dark:text-white">
                Upcoming with balance due
              </h2>
              <p className="mt-0.5 text-xs text-[#62748e] dark:text-slate-400">
                {loading
                  ? 'Checking upcoming balances…'
                  : `${totalCount ?? 0} confirmed booking${totalCount === 1 ? '' : 's'} still owing`}
              </p>
            </div>
          </div>

          {showTotal && (
            <div className="flex items-center gap-3 rounded-2xl bg-[#0f172b] py-2.5 pl-4 pr-5 text-white dark:bg-amber-500/15 dark:ring-1 dark:ring-amber-400/25">
              <span className="h-8 w-1 rounded-full bg-amber-400" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300 dark:text-amber-200/80">Total outstanding</p>
                <p className="font-display text-xl font-bold leading-tight tabular-nums">{formatPaise(totalAmountPaise)}</p>
              </div>
            </div>
          )}
        </div>

        {error ? (
          <ErrorState error={error} retry={onRetry} />
        ) : loading && !rows.length ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Wallet className="h-5 w-5" />}
            title="Nothing to collect"
            description="Every upcoming booking is fully paid."
          />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((b, idx) => {
              const pct = b.totalPaise > 0 ? Math.min(100, Math.round((b.amountPaidPaise / b.totalPaise) * 100)) : 0
              const parsed = parseISO(b.date)
              const r = 22
              const c = 2 * Math.PI * r

              return (
                <motion.li
                  key={b.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(idx * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/bookings/${b.id}`)}
                    className="focus-ring group flex h-full w-full flex-col rounded-3xl bg-white p-5 text-left ring-1 ring-zinc-200/80 transition-transform hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-18px_rgba(234,88,12,0.5)] hover:ring-amber-300/70 dark:bg-[#181e34] dark:ring-white/[0.07] dark:hover:ring-amber-400/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                        {format(parsed, 'EEE, d MMM')}
                        <span className="text-violet-400" aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatTime(b.slotStart)}</span>
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-600 dark:text-slate-600 dark:group-hover:text-amber-400"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="mt-4 flex items-center gap-4">
                      <div className="relative h-14 w-14 shrink-0">
                        <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90" aria-hidden="true">
                          <circle cx="28" cy="28" r={r} fill="none" className="stroke-zinc-200 dark:stroke-white/10" strokeWidth="5" />
                          <motion.circle
                            cx="28"
                            cy="28"
                            r={r}
                            fill="none"
                            className="stroke-emerald-500"
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeDasharray={c}
                            initial={{ strokeDashoffset: c }}
                            animate={{ strokeDashoffset: c - (pct / 100) * c }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold tabular-nums text-[#0f172b] dark:text-white">
                          {pct}%
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0f172b] dark:text-white">{b.customer.name}</p>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#62748e] dark:text-slate-400">{b.theatreName}</p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] text-[#62748e] dark:text-slate-400">
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          {b.customer.mobile}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-end justify-between gap-3 border-t border-dashed border-zinc-200 pt-4 dark:border-white/10">
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#62748e] dark:text-slate-400">Balance due</p>
                        <p className="mt-0.5 font-display text-xl font-bold leading-none tabular-nums text-amber-600 dark:text-amber-400">
                          {formatPaise(b.balanceDuePaise)}
                        </p>
                      </div>
                      <p className="text-right text-[11px] tabular-nums text-[#62748e] dark:text-slate-400">
                        Paid <strong className="font-semibold text-emerald-600 dark:text-emerald-400">{formatPaise(b.amountPaidPaise)}</strong>
                        <br />of {formatPaise(b.totalPaise)}
                      </p>
                    </div>
                  </button>
                </motion.li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
