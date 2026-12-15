import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { cn } from '@/admin/lib/utils/cn'
import { Skeleton } from './States'
import { AnimatedNumber } from './AnimatedNumber'

export interface StatCardRing {
  /** 0–100 arc fill percentage */
  percent: number
  /** Short centered label inside the ring, e.g. "7.4%" or "3 due" */
  label: string
}

/** A number with a label, for dashboards and list headers. Becomes a link when `to` is given. */
export function StatCard({ label, value, hint, icon, to, loading, tone = 'neutral', ring, vivid }: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  to?: string
  loading?: boolean
  tone?: 'neutral' | 'brand' | 'warning' | 'danger' | 'success' | 'info'
  ring?: StatCardRing
  /** a richer tinted surface with a solid icon tile, for cards that are the focus of a page */
  vivid?: boolean
}) {
  const accentColor = {
    info: { wash: 'bg-[linear-gradient(145deg,#f0f9ff,#ffffff_65%)] dark:bg-none', tile: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300', tab: 'bg-sky-500', icon: 'text-sky-500 dark:text-sky-400', stroke: 'stroke-sky-500 dark:stroke-sky-400', dot: 'fill-sky-600 dark:fill-sky-300', text: 'text-sky-700 dark:text-sky-300' },
    neutral: { wash: 'bg-[linear-gradient(145deg,#f4f4f7,#ffffff_65%)] dark:bg-none', tile: 'bg-zinc-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300', tab: 'bg-zinc-400', icon: 'text-zinc-500 dark:text-slate-400', stroke: 'stroke-zinc-400', dot: 'fill-zinc-500', text: 'text-zinc-600 dark:text-slate-300' },
    brand: { wash: 'bg-[linear-gradient(145deg,#f1ebff,#ffffff_65%)] dark:bg-none', tile: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300', tab: 'bg-violet-600', icon: 'text-violet-600 dark:text-violet-400', stroke: 'stroke-violet-600 dark:stroke-violet-400', dot: 'fill-violet-700 dark:fill-violet-300', text: 'text-violet-700 dark:text-violet-300' },
    warning: { wash: 'bg-[linear-gradient(145deg,#fff5dc,#ffffff_65%)] dark:bg-none', tile: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300', tab: 'bg-amber-500', icon: 'text-amber-500 dark:text-amber-400', stroke: 'stroke-amber-500 dark:stroke-amber-400', dot: 'fill-amber-600 dark:fill-amber-300', text: 'text-amber-700 dark:text-amber-300' },
    danger: { wash: 'bg-[linear-gradient(145deg,#ffe9ee,#ffffff_65%)] dark:bg-none', tile: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300', tab: 'bg-red-500', icon: 'text-red-500 dark:text-red-400', stroke: 'stroke-red-500 dark:stroke-red-400', dot: 'fill-red-600 dark:fill-red-300', text: 'text-red-600 dark:text-red-300' },
    success: { wash: 'bg-[linear-gradient(145deg,#e3f8ef,#ffffff_65%)] dark:bg-none', tile: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300', tab: 'bg-emerald-500', icon: 'text-emerald-500 dark:text-emerald-400', stroke: 'stroke-emerald-500 dark:stroke-emerald-400', dot: 'fill-emerald-600 dark:fill-emerald-300', text: 'text-emerald-700 dark:text-emerald-300' },
  }[tone]
  const rich = {
    neutral: { wash: 'bg-[linear-gradient(145deg,#e3e6ee,#f6f7fb_72%)] dark:bg-slate-500/10', tile: 'bg-slate-600 text-white', glow: 'text-slate-500' },
    brand: { wash: 'bg-[linear-gradient(145deg,#ddd0ff,#f4efff_72%)] dark:bg-violet-500/15', tile: 'bg-violet-600 text-white shadow-[0_8px_16px_-6px_rgba(124,58,237,0.6)]', glow: 'text-violet-600' },
    warning: { wash: 'bg-[linear-gradient(145deg,#ffe6b0,#fff7e3_72%)] dark:bg-amber-500/15', tile: 'bg-amber-500 text-white shadow-[0_8px_16px_-6px_rgba(245,158,11,0.6)]', glow: 'text-amber-600' },
    danger: { wash: 'bg-[linear-gradient(145deg,#ffd2db,#fff0f3_72%)] dark:bg-rose-500/15', tile: 'bg-rose-500 text-white shadow-[0_8px_16px_-6px_rgba(244,63,94,0.6)]', glow: 'text-rose-600' },
    success: { wash: 'bg-[linear-gradient(145deg,#c6f1dc,#ecfaf3_72%)] dark:bg-emerald-500/15', tile: 'bg-emerald-500 text-white shadow-[0_8px_16px_-6px_rgba(16,185,129,0.6)]', glow: 'text-emerald-600' },
    info: { wash: 'bg-[linear-gradient(145deg,#cde9ff,#eef7ff_72%)] dark:bg-sky-500/15', tile: 'bg-sky-500 text-white shadow-[0_8px_16px_-6px_rgba(14,165,233,0.6)]', glow: 'text-sky-600' },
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
        'relative flex h-full flex-col justify-start overflow-hidden rounded-[28px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-transform duration-200 dark:bg-[#12172a] dark:shadow-none',
        vivid ? rich.wash : accentColor.wash,
        to && 'group hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-18px_rgba(79,70,229,0.45)]',
      )}
    >
      {icon && (
        <span aria-hidden="true" className={cn('pointer-events-none absolute -bottom-5 -right-4 rotate-12 dark:hidden [&>svg]:h-32 [&>svg]:w-32 [&>svg]:stroke-[1.25]', vivid ? cn('opacity-[0.16]', rich.glow) : cn('opacity-[0.08]', accentColor.icon))}>{icon}</span>
      )}

      <div className="relative flex items-center justify-between gap-3">
        {icon ? (
          <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl [&>svg]:h-5 [&>svg]:w-5', vivid ? rich.tile : accentColor.tile)}>
            {icon}
          </span>
        ) : (
          <span />
        )}

        {ring && !loading && (
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg viewBox="0 0 48 48" className="h-16 w-16" aria-hidden="true">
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
            <span className={cn('absolute text-xs font-semibold tabular-nums leading-none', accentColor.text)}>
              {ring.label}
            </span>
          </div>
        )}
      </div>

      <div className="relative mt-5">
        <p className="text-[13px] font-semibold text-zinc-500 dark:text-slate-400">{label}</p>
        {loading ? (
          <Skeleton className="mt-2 h-8 w-24" />
        ) : (
          <p className="mt-0.5 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] tabular-nums text-[#0f172b] dark:text-white">
            {typeof value === 'string' || typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
          </p>
        )}
        {hint && <p className="mt-3 inline-flex max-w-full flex-wrap items-center rounded-2xl bg-white/80 px-3 py-1.5 text-xs leading-relaxed text-zinc-500 ring-1 ring-black/[0.04] dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10">{hint}</p>}
      </div>
    </div>
  )

  return to ? <Link to={to} className="focus-ring block h-full rounded-[28px]">{body}</Link> : body
}
