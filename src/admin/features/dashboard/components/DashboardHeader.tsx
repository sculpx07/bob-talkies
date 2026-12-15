import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Clock } from 'lucide-react'
import type { ReportOverview } from '@/admin/features/reports/types'
import { Skeleton } from '@/admin/components/ui'

interface DashboardHeaderProps {
  firstName: string
  today: string
  overview?: ReportOverview
  overviewLoading?: boolean
  seesBookings: boolean
  seesReports: boolean
}

/** Editorial welcome header with date line, live capacity pulse, and unified pill actions. */
export function DashboardHeader({
  firstName,
  today,
  overview,
  overviewLoading,
  seesBookings,
  seesReports,
}: DashboardHeaderProps) {
  useEffect(() => {
    document.title = `Hello, ${firstName} · BOB Talkies Admin`
  }, [firstName])

  const formattedDate = format(parseISO(today), 'EEEE, d MMMM yyyy')

  return (
    <header className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="font-medium text-[#62748e] dark:text-slate-400">
            {formattedDate}
          </span>

          {overviewLoading ? (
            <Skeleton className="h-4 w-28 rounded-full" />
          ) : overview ? (
            <>
              <span className="text-zinc-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-violet-700 dark:text-violet-400">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-600 dark:bg-violet-400" aria-hidden="true" />
                <span className="tabular-nums">{overview.today.occupancy}%</span> capacity today
              </span>
              {overview.activeHolds > 0 && (
                <>
                  <span className="text-zinc-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span className="tabular-nums">{overview.activeHolds}</span> active hold{overview.activeHolds === 1 ? '' : 's'}
                  </span>
                </>
              )}
            </>
          ) : null}
        </div>

        <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#0f172b] dark:text-white sm:text-[32px]">
          Hello, {firstName}
        </h1>
        <p className="mt-1 text-[13.5px] text-[#62748e] dark:text-slate-400">
          Venue overview across today&apos;s celebrations, collections, and upcoming slot pace.
        </p>
      </div>

      {(seesBookings || seesReports) && (
        <div className="inline-flex w-fit items-center gap-1 rounded-full bg-slate-100/90 p-1 ring-1 ring-inset ring-slate-200/70 dark:bg-[#232736] dark:ring-white/[0.06]">
          {seesBookings && (
            <Link
              to="/bookings"
              className="focus-ring inline-flex items-center rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold text-violet-700 shadow-[0_2px_8px_-2px_rgba(15,23,43,0.12)] transition-transform hover:text-violet-800 dark:bg-violet-600 dark:text-white dark:shadow-[0_4px_14px_-2px_rgba(124,58,237,0.55)] dark:hover:bg-violet-500 dark:hover:text-white"
            >
              Bookings
            </Link>
          )}
          {seesReports && (
            <Link
              to="/reports"
              className={
                seesBookings
                  ? 'focus-ring inline-flex items-center rounded-full px-4 py-1.5 text-[13px] font-medium text-[#62748e] transition-all hover:bg-white/70 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                  : 'focus-ring inline-flex items-center rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold text-violet-700 shadow-[0_2px_8px_-2px_rgba(15,23,43,0.12)] transition-transform hover:text-violet-800 dark:bg-violet-600 dark:text-white dark:shadow-[0_4px_14px_-2px_rgba(124,58,237,0.55)] dark:hover:bg-violet-500 dark:hover:text-white'
              }
            >
              Reports
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
