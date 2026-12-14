import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Skeleton } from '@/admin/components/ui'
import type { ReportSummary } from '@/admin/features/reports/types'
import { shortDate } from '@/admin/features/reports/utils'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'

interface RevenueOverviewCardProps {
  summary?: ReportSummary
  className?: string
}

interface AreaPoint {
  label: string
  value: number
  bookings: number
  collectedPaise: number
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>) {
  if (!coords.length) return ''
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i]
    const p1 = coords[i + 1]
    const cx = ((p0.x + p1.x) / 2).toFixed(2)
    d += ` C ${cx} ${p0.y.toFixed(2)}, ${cx} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`
  }
  return d
}

/** Interactive smooth SVG area chart for 30-day revenue. */
function RevenueAreaChart({ points }: { points: AreaPoint[] }) {
  const [active, setActive] = useState<number | null>(null)
  const gradId = useId()

  const width = 600
  const height = 180
  const padTop = 14
  const padBottom = 8
  const plotHeight = height - padTop - padBottom

  const max = Math.max(0, ...points.map((p) => p.value))
  const scaleMax = max > 0 ? max : 1

  const coords = points.map((p, i) => ({
    x: points.length > 1 ? (i / (points.length - 1)) * width : width / 2,
    y: padTop + plotHeight - (p.value / scaleMax) * plotHeight,
  }))

  const linePath = buildSmoothPath(coords)
  const lastX = coords[coords.length - 1]?.x ?? width
  const firstX = coords[0]?.x ?? 0
  const areaPath = linePath ? `${linePath} L ${lastX.toFixed(2)} ${height} L ${firstX.toFixed(2)} ${height} Z` : ''

  const tickIdx = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])
  const hovered = active !== null ? points[active] : null
  const activeCoord = active !== null ? coords[active] : null

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <div className="mb-1 flex items-center justify-between text-[11px] font-medium tabular-nums text-zinc-400 dark:text-slate-500">
        <span>{max > 0 ? formatPaise(max) : '₹0'}</span>
        <span>Daily revenue</span>
      </div>

      <div className="relative h-44 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label="Revenue per day for the last 30 days"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal reference lines */}
          <line x1="0" y1={padTop} x2={width} y2={padTop} stroke="currentColor" strokeDasharray="4 4" className="text-zinc-200/80 dark:text-white/[0.07]" />
          <line x1="0" y1={padTop + plotHeight / 2} x2={width} y2={padTop + plotHeight / 2} stroke="currentColor" strokeDasharray="4 4" className="text-zinc-100 dark:text-white/[0.05]" />
          <line x1="0" y1={height} x2={width} y2={height} stroke="currentColor" className="text-zinc-200 dark:text-white/10" />

          {areaPath && (
            <motion.path
              d={areaPath}
              fill={`url(#${gradId})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            />
          )}
          {linePath && (
            <motion.path
              d={linePath}
              fill="none"
              stroke="#7c3aed"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0, opacity: 0.35 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            />
          )}

          {activeCoord && (
            <line
              x1={activeCoord.x}
              y1={padTop}
              x2={activeCoord.x}
              y2={height}
              stroke="#8b5cf6"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {activeCoord && (
          <span
            className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-violet-600 shadow-[0_0_0_4px_rgba(124,58,237,0.2)] dark:border-[#12172a]"
            style={{
              left: `${(activeCoord.x / width) * 100}%`,
              top: `${(activeCoord.y / height) * 100}%`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Accessible column hover / focus scrubbers */}
        <div className="absolute inset-0 flex">
          {points.map((p, i) => (
            <button
              key={p.label + i}
              type="button"
              aria-label={`${p.label}: ${formatPaise(p.value)}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="h-full min-w-0 flex-1 focus:outline-none"
            />
          ))}
        </div>

        {hovered && active !== null && (
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-2 w-max max-w-[15rem] -translate-x-1/2 rounded-xl bg-[#0f172b] px-3 py-2 text-xs text-white shadow-elevated dark:border dark:border-white/10 dark:bg-[#1a2035]"
            style={{ left: `clamp(4.5rem, ${(active / Math.max(1, points.length - 1)) * 100}%, calc(100% - 4.5rem))` }}
          >
            <p className="text-[11px] font-medium text-slate-400">{hovered.label}</p>
            <p className="mt-0.5 font-display text-sm font-semibold tabular-nums text-white">{formatPaise(hovered.value)}</p>
            <p className="mt-0.5 text-[11px] text-slate-300">
              {hovered.bookings} booking{hovered.bookings === 1 ? '' : 's'} · {formatPaise(hovered.collectedPaise)} collected
            </p>
          </div>
        )}
      </div>

      <div className="relative mt-2 h-4 text-[11px] font-medium text-[#62748e] dark:text-slate-400">
        {points.map((p, i) =>
          tickIdx.has(i) ? (
            <span
              key={i}
              className={cn('absolute whitespace-nowrap', i === 0 ? 'left-0' : i === points.length - 1 ? 'right-0' : '-translate-x-1/2')}
              style={i !== 0 && i !== points.length - 1 ? { left: `${(i / Math.max(1, points.length - 1)) * 100}%` } : undefined}
            >
              {p.label}
            </span>
          ) : null,
        )}
      </div>
    </div>
  )
}

/** 30-day revenue trend card with hero total, tonal summary chips, and smooth area visualization. */
export function RevenueOverviewCard({ summary, className }: RevenueOverviewCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-[30px] border border-zinc-200/75 bg-white p-6 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] dark:border-white/[0.08] dark:bg-[#12172a] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#62748e] dark:text-slate-400">Revenue, last 30 days</p>
          {summary ? (
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <span className="font-display text-[28px] font-bold leading-none tracking-tight tabular-nums text-[#0f172b] dark:text-white">
                {formatPaise(summary.totals.revenuePaise)}
              </span>
              <span className="text-xs font-medium text-[#62748e] dark:text-slate-400">
                from {summary.totals.bookings} booking{summary.totals.bookings === 1 ? '' : 's'}
              </span>
            </div>
          ) : (
            <Skeleton className="mt-2 h-8 w-40" />
          )}
        </div>

        <Link
          to="/reports"
          className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-[#f1f3f8] px-3.5 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-[#e7eaf2] dark:bg-[#181e34] dark:text-violet-300 dark:ring-1 dark:ring-white/10 dark:hover:bg-[#222a46]"
        >
          Reports <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {summary ? (
        <div className="mt-5 flex flex-1 flex-col justify-between gap-5">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#f4f5f8] px-3.5 py-2.5 dark:bg-[#181e34]">
              <p className="text-[11px] font-medium text-[#62748e] dark:text-slate-400">Collected</p>
              <p className="mt-0.5 font-display text-sm font-semibold tabular-nums text-[#0f172b] dark:text-white sm:text-base">
                {formatPaise(summary.totals.collectedPaise)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f4f5f8] px-3.5 py-2.5 dark:bg-[#181e34]">
              <p className="text-[11px] font-medium text-[#62748e] dark:text-slate-400">Avg. booking</p>
              <p className="mt-0.5 font-display text-sm font-semibold tabular-nums text-[#0f172b] dark:text-white sm:text-base">
                {formatPaise(summary.totals.averageOrderPaise)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f4f5f8] px-3.5 py-2.5 dark:bg-[#181e34]">
              <p className="text-[11px] font-medium text-[#62748e] dark:text-slate-400">Occupancy</p>
              <p className="mt-0.5 font-display text-sm font-semibold tabular-nums text-[#0f172b] dark:text-white sm:text-base">
                {summary.totals.occupancy}%
              </p>
            </div>
          </div>

          <RevenueAreaChart
            points={summary.daily.map((d) => ({
              label: shortDate(d.date),
              value: d.revenuePaise,
              bookings: d.bookings,
              collectedPaise: d.collectedPaise,
            }))}
          />
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      )}
    </div>
  )
}
