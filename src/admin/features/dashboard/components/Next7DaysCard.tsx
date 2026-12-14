import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Users } from 'lucide-react'
import { Skeleton } from '@/admin/components/ui'
import type { ReportOverview } from '@/admin/features/reports/types'
import { formatDate } from '@/admin/lib/utils/date'
import { cn } from '@/admin/lib/utils/cn'

interface Next7DaysCardProps {
  days?: ReportOverview['nextDays']
  className?: string
}

/** Modern borderless 7-day selector + clean editorial day breakdown. */
export function Next7DaysCard({ days, className }: Next7DaysCardProps) {
  const [selectedIdx, setSelectedIdx] = useState(0)

  const totalBookings = days?.reduce((sum, d) => sum + d.bookings, 0) ?? 0
  const totalSlots = days?.reduce((sum, d) => sum + d.sellableSlots, 0) ?? 0
  const totalGuests = days?.reduce((sum, d) => sum + d.guests, 0) ?? 0
  const avgOccupancy = totalSlots > 0 ? Math.round((totalBookings / totalSlots) * 100) : 0

  const safeIdx = days && selectedIdx < days.length ? selectedIdx : 0
  const selected = days?.[safeIdx]
  const selectedPct = selected ? Math.min(100, Math.max(0, selected.occupancy)) : 0
  const availableSlots = selected ? Math.max(0, selected.sellableSlots - selected.bookings) : 0

  const radius = 19
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (selectedPct / 100) * circumference

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-[30px] border border-zinc-200/75 bg-white p-6 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] dark:border-white/[0.08] dark:bg-[#12172a] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#0f172b] dark:text-white">
            Next 7 days
          </h2>
          <p className="mt-0.5 text-xs text-[#62748e] dark:text-slate-400">
            Select a date to inspect slot pace
          </p>
        </div>
        {days && (
          <span className="shrink-0 rounded-full bg-[#f1f3f8] px-3 py-1 text-xs font-semibold tabular-nums text-[#0f172b] dark:bg-[#181e34] dark:text-slate-200 dark:ring-1 dark:ring-white/10">
            {totalBookings} / {totalSlots} slots
          </span>
        )}
      </div>

      {days && selected ? (
        <div className="mt-6 flex flex-1 flex-col justify-between gap-6">
          {/* Clean floating 7-day ribbon (no enclosing box) */}
          <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Next 7 days">
            {days.map((d, i) => {
              const isSelected = i === safeIdx
              const isToday = i === 0
              const hasBookings = d.bookings > 0
              return (
                <button
                  key={d.date}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`${formatDate(d.date)}: ${d.bookings} of ${d.sellableSlots} slots booked`}
                  onClick={() => setSelectedIdx(i)}
                  className={cn(
                    'focus-ring relative flex flex-col items-center justify-center rounded-2xl py-2.5 transition-colors duration-150',
                    isSelected
                      ? 'text-white'
                      : 'text-[#0f172b] hover:bg-[#f4f5f8] dark:text-slate-200 dark:hover:bg-white/[0.05]',
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="next7days-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-2xl bg-violet-700 shadow-[0_8px_18px_-6px_rgba(109,40,217,0.55)] dark:bg-violet-600"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={cn(
                      'relative z-10 text-[10px] font-semibold uppercase tracking-wide',
                      isSelected ? 'text-violet-200' : 'text-[#62748e] dark:text-slate-400',
                    )}
                  >
                    {isToday ? 'Today' : format(parseISO(d.date), 'EEE')}
                  </span>
                  <span className="relative z-10 mt-1 font-display text-lg font-bold tabular-nums leading-none">
                    {format(parseISO(d.date), 'd')}
                  </span>
                  <span
                    className={cn(
                      'relative z-10 mt-2 h-1.5 w-1.5 rounded-full transition-colors',
                      isSelected
                        ? hasBookings ? 'bg-white' : 'bg-violet-300/60'
                        : hasBookings ? 'bg-violet-600 dark:bg-violet-400' : 'bg-zinc-200 dark:bg-white/15',
                    )}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>

          {/* Flat editorial selected-day breakdown (zero nested boxes) */}
          <div className="border-t border-zinc-100 pt-5 dark:border-white/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
                    <circle
                      cx="24"
                      cy="24"
                      r={radius}
                      fill="none"
                      className="stroke-zinc-200/80 dark:stroke-white/10"
                      strokeWidth="3"
                    />
                    {selectedPct > 0 && (
                      <motion.circle
                        cx="24"
                        cy="24"
                        r={radius}
                        fill="none"
                        className="stroke-violet-600 dark:stroke-violet-400"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: dashOffset }}
                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        transform="rotate(-90 24 24)"
                      />
                    )}
                  </svg>
                  <span className="absolute text-[10px] font-bold tabular-nums text-[#0f172b] dark:text-white">
                    {selected.occupancy}%
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={selected.date}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                  >
                    <p className="text-xs font-medium text-violet-700 dark:text-violet-400">
                      {safeIdx === 0 ? 'Today' : format(parseISO(selected.date), 'EEEE')}
                    </p>
                    <p className="font-display text-base font-semibold text-[#0f172b] dark:text-white">
                      {format(parseISO(selected.date), 'd MMMM yyyy')}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <Link
                to={`/bookings?date=${selected.date}`}
                className="focus-ring inline-flex items-center gap-1 rounded-full bg-[#f1f3f8] px-3.5 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-[#e7eaf2] dark:bg-[#181e34] dark:text-violet-300 dark:ring-1 dark:ring-white/10 dark:hover:bg-[#222a46]"
              >
                Open day <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-zinc-100 dark:divide-white/[0.06]">
              <div className="pr-3">
                <p className="text-xs font-medium text-[#62748e] dark:text-slate-400">Booked</p>
                <p className="mt-1 font-display text-2xl font-bold leading-none tabular-nums text-[#0f172b] dark:text-white">
                  {selected.bookings}
                </p>
              </div>
              <div className="px-4">
                <p className="text-xs font-medium text-[#62748e] dark:text-slate-400">Open slots</p>
                <p className="mt-1 font-display text-2xl font-bold leading-none tabular-nums text-[#0f172b] dark:text-white">
                  {availableSlots}
                </p>
              </div>
              <div className="pl-4">
                <p className="text-xs font-medium text-[#62748e] dark:text-slate-400">Guests</p>
                <p className="mt-1 font-display text-2xl font-bold leading-none tabular-nums text-[#0f172b] dark:text-white">
                  {selected.guests}
                </p>
              </div>
            </div>

            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#f1f3f8] dark:bg-white/10">
              <motion.div
                className="h-full rounded-full bg-violet-600 dark:bg-violet-500"
                initial={{ width: 0 }}
                animate={{ width: `${selectedPct}%` }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#62748e] dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              <strong className="font-semibold tabular-nums text-[#0f172b] dark:text-white">{totalGuests}</strong> guests scheduled
            </span>
            <span className="tabular-nums">
              <strong className="font-semibold text-[#0f172b] dark:text-white">{avgOccupancy}%</strong> 7-day occupancy
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      )}
    </div>
  )
}
