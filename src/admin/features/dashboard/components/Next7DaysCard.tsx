import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, TrendingUp, Users } from 'lucide-react'
import { Skeleton } from '@/admin/components/ui'
import type { ReportOverview } from '@/admin/features/reports/types'
import { formatDate } from '@/admin/lib/utils/date'
import { cn } from '@/admin/lib/utils/cn'

interface Next7DaysCardProps {
  days?: ReportOverview['nextDays']
  className?: string
}

/**
 * Pace card (white in light mode, deep violet in dark mode): a 7-day bar strip where each day's bar is its own occupancy,
 * and a glowing gauge + glass stat tiles for the selected day.
 * Light/dark follow the admin theme via the `dark:` variant.
 */
export function Next7DaysCard({ days, className }: Next7DaysCardProps) {
  const [selectedIdx, setSelectedIdx] = useState(0)
  const gradientId = useId()

  const totalBookings = days?.reduce((sum, d) => sum + d.bookings, 0) ?? 0
  const totalSlots = days?.reduce((sum, d) => sum + d.sellableSlots, 0) ?? 0
  const totalGuests = days?.reduce((sum, d) => sum + d.guests, 0) ?? 0
  const avgOccupancy = totalSlots > 0 ? Math.round((totalBookings / totalSlots) * 100) : 0

  const safeIdx = days && selectedIdx < days.length ? selectedIdx : 0
  const selected = days?.[safeIdx]
  const selectedPct = selected ? Math.min(100, Math.max(0, selected.occupancy)) : 0
  const availableSlots = selected ? Math.max(0, selected.sellableSlots - selected.bookings) : 0

  const radius = 42
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (selectedPct / 100) * circumference

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden rounded-[28px] bg-white p-6 text-[#0f172b] shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] ring-1 ring-zinc-200/80 dark:bg-[#12172a] dark:text-white dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)] dark:ring-white/[0.08]',
        className,
      )}
    >

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-700 dark:text-slate-400">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Next 7 days
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#0f172b] dark:text-white">Slot pace</h2>
        </div>
        {days && (
          <div className="shrink-0 rounded-2xl bg-[#f1f3f8] px-3 py-1.5 text-right ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-white/10">
            <p className="font-display text-base font-bold leading-none tabular-nums">
              {totalBookings}<span className="text-[#62748e] dark:text-slate-500"> / {totalSlots}</span>
            </p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-[#62748e] dark:text-slate-400">slots booked</p>
          </div>
        )}
      </div>

      {days && selected ? (
        <div className="relative mt-6 flex flex-1 flex-col gap-5">
          {/* 7-day bar strip: each bar's height is that day's occupancy */}
          <div className="grid grid-cols-7 gap-2" role="tablist" aria-label="Next 7 days">
            {days.map((d, i) => {
              const isSelected = i === safeIdx
              const pct = Math.min(100, Math.max(0, d.occupancy))
              return (
                <button
                  key={d.date}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`${formatDate(d.date)}: ${d.bookings} of ${d.sellableSlots} slots booked`}
                  onClick={() => setSelectedIdx(i)}
                  className={cn(
                    'group relative flex flex-col items-center rounded-2xl px-1 pb-2.5 pt-2 outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-fuchsia-300',
                    isSelected ? 'bg-violet-50 ring-1 ring-violet-200 dark:bg-[#181e34] dark:ring-white/10' : 'hover:bg-zinc-100 dark:hover:bg-white/[0.05]',
                  )}
                >
                  <span className={cn('text-[10px] font-semibold uppercase tracking-wide', isSelected ? 'text-violet-800 dark:text-white' : 'text-[#62748e] dark:text-slate-500')}>
                    {i === 0 ? 'Today' : format(parseISO(d.date), 'EEE')}
                  </span>

                  <span className="mt-2 flex h-14 w-3 items-end overflow-hidden rounded-full bg-zinc-200/80 dark:bg-white/[0.08]">
                    <motion.span
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(pct, d.bookings > 0 ? 12 : 4)}%` }}
                      transition={{ duration: 0.6, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                      className={cn(
                        'w-full rounded-full',
                        isSelected
                          ? 'bg-[linear-gradient(180deg,#d946ef,#7c3aed)] shadow-[0_0_10px_rgba(168,85,247,0.45)] dark:bg-violet-500 dark:shadow-none'
                          : d.bookings > 0 ? 'bg-violet-400 dark:bg-violet-500/60' : 'bg-zinc-300 dark:bg-white/15',
                      )}
                    />
                  </span>

                  <span className={cn('mt-2 font-display text-base font-bold tabular-nums leading-none', isSelected ? 'text-[#0f172b] dark:text-white' : 'text-[#475569] dark:text-slate-300')}>
                    {format(parseISO(d.date), 'd')}
                  </span>
                </button>
              )
            })}
          </div>

          {/* selected day */}
          <div className="rounded-3xl bg-slate-50 p-4 ring-1 ring-zinc-200/70 dark:bg-transparent dark:ring-0">
            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90" aria-hidden="true">
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#7c3aed" />
                      <stop offset="100%" stopColor="#a78bfa" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="50" r={radius} fill="none" className="stroke-zinc-200 dark:stroke-white/[0.12]" strokeWidth="9" />
                  {selectedPct > 0 && (
                    <motion.circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke={`url(#${gradientId})`}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: dashOffset }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-xl font-bold leading-none tabular-nums">{selected.occupancy}%</span>
                  <span className="mt-1 text-[9px] font-semibold uppercase tracking-widest text-[#62748e] dark:text-slate-400">filled</span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selected.date}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.16 }}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                      {safeIdx === 0 ? 'Today' : format(parseISO(selected.date), 'EEEE')}
                    </p>
                    <p className="mt-0.5 font-display text-lg font-semibold leading-tight text-[#0f172b] dark:text-white">
                      {format(parseISO(selected.date), 'd MMM yyyy')}
                    </p>
                  </motion.div>
                </AnimatePresence>
                <Link
                  to={`/bookings?date=${selected.date}`}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_8px_18px_-6px_rgba(109,40,217,0.55)] outline-none transition hover:bg-violet-800 dark:bg-[#181e34] dark:text-violet-300 dark:shadow-none dark:ring-1 dark:ring-white/10 dark:hover:bg-[#222a46] focus-visible:ring-2 focus-visible:ring-fuchsia-300"
                >
                  Open day <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: 'Booked', value: selected.bookings },
                { label: 'Open', value: availableSlots },
                { label: 'Guests', value: selected.guests },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-white px-3 py-2.5 ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-white/10">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#62748e] dark:text-slate-500">{s.label}</p>
                  <p className="mt-1 font-display text-xl font-bold leading-none tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* week summary */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f3f8] px-3 py-1.5 ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-white/10">
              <Users className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
              <strong className="font-semibold tabular-nums">{totalGuests}</strong>
              <span className="text-[#62748e] dark:text-slate-400">guests scheduled</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f3f8] px-3 py-1.5 ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-white/10">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
              <strong className="font-semibold tabular-nums">{avgOccupancy}%</strong>
              <span className="text-[#62748e] dark:text-slate-400">7-day occupancy</span>
            </span>
          </div>
        </div>
      ) : (
        <div className="relative mt-6 space-y-5">
          <Skeleton className="h-24 w-full rounded-2xl !bg-zinc-100 dark:!bg-white/10" />
          <Skeleton className="h-40 w-full rounded-2xl !bg-zinc-100 dark:!bg-white/10" />
        </div>
      )}
    </div>
  )
}
