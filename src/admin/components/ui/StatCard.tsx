import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { cn } from '@/admin/lib/utils/cn'
import { Skeleton } from './States'

export interface StatCardRing {
  /** 0–100 arc fill percentage */
  percent: number
  /** Short centered label inside the ring, e.g. "7.4%" or "3 due" */
  label: string
}

/** A number with a label, for dashboards and list headers. Becomes a link when `to` is given. */
export function StatCard({ label, value, hint, icon, to, loading, tone = 'neutral', ring }: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  to?: string
  loading?: boolean
  tone?: 'neutral' | 'brand' | 'warning' | 'danger' | 'success'
  ring?: StatCardRing
}) {
  const accentColor = {
    neutral: { tab: 'bg-zinc-400', icon: 'text-zinc-500 dark:text-slate-400', stroke: 'stroke-zinc-400', dot: 'fill-zinc-500', text: 'text-zinc-600 dark:text-slate-300' },
    brand: { tab: 'bg-violet-600', icon: 'text-violet-600 dark:text-violet-400', stroke: 'stroke-violet-600 dark:stroke-violet-400', dot: 'fill-violet-700 dark:fill-violet-300', text: 'text-violet-700 dark:text-violet-300' },
    warning: { tab: 'bg-amber-500', icon: 'text-amber-500 dark:text-amber-400', stroke: 'stroke-amber-500 dark:stroke-amber-400', dot: 'fill-amber-600 dark:fill-amber-300', text: 'text-amber-700 dark:text-amber-300' },
    danger: { tab: 'bg-red-500', icon: 'text-red-500 dark:text-red-400', stroke: 'stroke-red-500 dark:stroke-red-400', dot: 'fill-red-600 dark:fill-red-300', text: 'text-red-600 dark:text-red-300' },
    success: { tab: 'bg-emerald-500', icon: 'text-emerald-500 dark:text-emerald-400', stroke: 'stroke-emerald-500 dark:stroke-emerald-400', dot: 'fill-emerald-600 dark:fill-emerald-300', text: 'text-emerald-700 dark:text-emerald-300' },
  }[tone]

  const pct = ring ? Math.min(100, Math.max(0, ring.percent)) : 0
  const radius = 19
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (pct / 100) * circumference
  const angleRad = ((pct / 100) * 360 - 90) * (Math.PI / 180)
  const dotX = 24 + radius * Math.cos(angleRad)
  const dotY = 24 + radius * Math.sin(angleRad)

  const body = (
    <div
      className={cn(
        'relative flex h-full flex-col justify-between overflow-hidden rounded-[30px] border border-zinc-200/75 bg-white p-5 pr-7 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] transition-all duration-200 dark:border-white/[0.08] dark:bg-[#12172a] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]',
        to && 'group hover:-translate-y-0.5 hover:border-violet-300/80 hover:shadow-[0_12px_28px_-12px_rgba(109,40,217,0.16)] dark:hover:border-violet-500/40 dark:hover:shadow-[0_14px_32px_-12px_rgba(124,58,237,0.28)]',
      )}
    >
      {/* Right-edge chamfered accent tab */}
      <span
        className={cn('pointer-events-none absolute right-0 top-1/2 h-[52%] w-2 -translate-y-1/2', accentColor.tab)}
        style={{ clipPath: 'polygon(0 12%, 100% 0, 100% 100%, 0 88%)' }}
        aria-hidden="true"
      />

      <div className="flex items-center justify-between gap-3">
        {icon ? (
          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center [&>svg]:h-6 [&>svg]:w-6 [&>svg]:stroke-[1.75]', accentColor.icon)}>
            {icon}
          </span>
        ) : (
          <span />
        )}

        {ring && !loading && (
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                className="stroke-zinc-200/75 dark:stroke-white/10"
                strokeWidth="2.5"
              />
              {pct > 0 && (
                <>
                  <motion.circle
                    cx="24"
                    cy="24"
                    r={radius}
                    fill="none"
                    className={accentColor.stroke}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: dashOffset }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                    transform="rotate(-90 24 24)"
                  />
                  <motion.circle
                    cx={dotX}
                    cy={dotY}
                    r="2.2"
                    className={accentColor.dot}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, delay: 0.75 }}
                  />
                </>
              )}
            </svg>
            <span className={cn('absolute text-[10px] font-semibold tabular-nums leading-none', accentColor.text)}>
              {ring.label}
            </span>
          </div>
        )}
      </div>

      <div className="mt-3">
        <p className="text-[13px] font-medium text-zinc-500 dark:text-slate-400">{label}</p>
        {loading ? (
          <Skeleton className="mt-2 h-8 w-24" />
        ) : (
          <p className="mt-0.5 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] tabular-nums text-[#0f172b] dark:text-white">
            {value}
          </p>
        )}
        {hint && <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 dark:text-slate-400">{hint}</p>}
      </div>
    </div>
  )

  return to ? <Link to={to} className="focus-ring block h-full rounded-[30px]">{body}</Link> : body
}
