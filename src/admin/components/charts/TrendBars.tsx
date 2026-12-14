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

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      {/* top gridline with the scale */}
      <div className="flex items-end justify-between pb-1.5 text-[11px] font-medium text-zinc-400">
        <span className="tabular-nums">{max > 0 ? format(max) : ''}</span>
      </div>
      <div
        role="img"
        aria-label={ariaLabel}
        className="relative flex items-end gap-[3px] border-b border-zinc-200"
        style={{ height }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-zinc-200/80 dark:border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-zinc-100 dark:border-white/[0.06]" aria-hidden="true" />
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
              className="group relative flex h-full min-w-0 flex-1 items-end focus:outline-none"
            >
              {active === i && (
                <span className="pointer-events-none absolute inset-0 rounded-t bg-violet-50/70 dark:bg-violet-500/15" aria-hidden="true" />
              )}
              <span
                className={cn(
                  'relative block w-full rounded-t-[3px] transition-all duration-150',
                  p.value > 0
                    ? 'bg-violet-600/85 group-hover:bg-violet-700 group-focus-visible:bg-violet-700 dark:bg-violet-500 dark:group-hover:bg-violet-400'
                    : 'bg-zinc-100/60 dark:bg-white/[0.04]',
                  active === i && p.value > 0 && 'bg-violet-700 shadow-[0_0_0_1px_rgba(109,40,217,0.15)]',
                  isDimmed && p.value > 0 && 'opacity-45',
                )}
                style={{ height: p.value > 0 ? `max(${pct}%, 4px)` : 2 }}
              />
            </button>
          )
        })}
        {hovered && active !== null && (
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-2.5 w-max max-w-[15rem] -translate-x-1/2 rounded-lg bg-[#0f172b] px-3 py-2 text-xs text-white shadow-elevated"
            style={{ left: `clamp(4.5rem, ${((active + 0.5) / points.length) * 100}%, calc(100% - 4.5rem))` }}
          >
            <p className="text-[11px] font-medium text-zinc-400">{hovered.label}</p>
            <p className="mt-0.5 font-display text-sm font-semibold tabular-nums text-white">{format(hovered.value)}</p>
            {hovered.details && <div className="mt-0.5 text-[11px] text-zinc-300">{hovered.details}</div>}
          </div>
        )}
      </div>
      <div className="relative mt-2 h-4 text-[11px] font-medium text-zinc-400">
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
