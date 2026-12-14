import { useState, type ReactNode } from 'react'
import { cn } from '@/admin/lib/utils/cn'

export interface TrendPoint {
  /** shown under the axis (first / middle / last only) and in the tooltip */
  label: string
  value: number
  /** extra tooltip lines */
  details?: ReactNode
}

/**
 * One series over time as vertical bars, with a hover / focus tooltip.
 * Single series = one brand colour, no legend (the card title names it).
 */
export function TrendBars({ points, format, height = 180, ariaLabel }: {
  points: TrendPoint[]
  format: (value: number) => string
  height?: number
  ariaLabel: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(0, ...points.map((p) => p.value))
  const tickIdx = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])
  const hovered = active !== null ? points[active] : null

  const peak = max > 0 ? points.findIndex((p) => p.value === max) : -1

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <div
        role="img"
        aria-label={ariaLabel}
        className="relative flex items-end gap-[5px] px-1 pb-0 pt-9"
        style={{ height: height + 36 }}
      >
        <span className="pointer-events-none absolute left-1 top-3 text-[11px] font-semibold tabular-nums text-slate-400">{max > 0 ? `Peak ${format(max)}` : 'No data yet'}</span>
        <div className="pointer-events-none absolute inset-x-0 top-9 border-t border-dashed border-zinc-200 dark:border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+14px)] border-t border-dashed border-zinc-200/70 dark:border-white/[0.06]" aria-hidden="true" />
        {points.map((p, i) => {
          const pct = max ? (p.value / max) * 100 : 0
          const isDimmed = active !== null && active !== i
          return (
            <button
              key={p.label + i}
              type="button"
              aria-label={`${p.label}: ${format(p.value)}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="group relative flex h-full min-w-0 flex-1 items-end justify-center focus:outline-none"
            >
              <span
                className={cn(
                  'relative block w-full max-w-[22px] rounded-full transition-all duration-200',
                  p.value > 0
                    ? 'bg-[linear-gradient(180deg,#8b5cf6,#6366f1_70%,#a5b4fc)]'
                    : 'bg-zinc-200/80 dark:bg-white/10',
                  p.value > 0 && i === peak && 'shadow-[0_8px_20px_-6px_rgba(99,102,241,0.7)]',
                  active === i && p.value > 0 && 'shadow-[0_10px_24px_-6px_rgba(99,102,241,0.85)] brightness-110',
                  isDimmed && p.value > 0 && 'opacity-40',
                )}
                style={{ height: p.value > 0 ? `max(calc(${pct}% - 0px), 8px)` : 6, maxHeight: '100%' }}
              />
            </button>
          )
        })}
        {hovered && active !== null && (
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-2 w-max max-w-[15rem] -translate-x-1/2 rounded-2xl bg-[#0f172b] px-3.5 py-2.5 text-xs text-white shadow-elevated"
            style={{ left: `clamp(4.5rem, ${((active + 0.5) / points.length) * 100}%, calc(100% - 4.5rem))` }}
          >
            <p className="text-[11px] font-medium text-zinc-400">{hovered.label}</p>
            <p className="mt-0.5 font-display text-base font-bold tabular-nums text-white">{format(hovered.value)}</p>
            {hovered.details && <div className="mt-0.5 text-[11px] text-zinc-300">{hovered.details}</div>}
          </div>
        )}
      </div>
      <div className="relative mx-1 mt-3 h-4 text-[11px] font-medium text-zinc-400">
        {points.map((p, i) =>
          tickIdx.has(i) ? (
            <span
              key={i}
              className={cn('absolute whitespace-nowrap', i === 0 ? 'left-0' : i === points.length - 1 ? 'right-0' : '-translate-x-1/2')}
              style={i !== 0 && i !== points.length - 1 ? { left: `${((i + 0.5) / points.length) * 100}%` } : undefined}
            >
              {p.label}
            </span>
          ) : null,
        )}
      </div>
    </div>
  )
}
