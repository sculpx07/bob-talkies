import { useState, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/admin/lib/utils/cn'

/** Look shared by the Sales and Website report views: soft rounded cards, stat cards and the daily bar chart. */

/* Page-scoped look for the cards on this page (same props as the shared Card parts). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-3xl border border-slate-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_32px_-20px_rgba(15,23,42,0.18)]', className)} {...rest} />
}
export function CardHeader({ title, description, actions, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 px-7 pb-1 pt-6', className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-[13px] leading-5 text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}
export function CardBody({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-7 pb-7 pt-4', className)} {...rest} />
}

type CardTone = 'neutral' | 'brand' | 'warning' | 'success' | 'danger'
const CARD_TONE: Record<CardTone, { card: string; icon: string; halo: string }> = {
  neutral: { card: 'to-slate-100/80 border-slate-200/70', icon: 'text-slate-500', halo: 'bg-slate-200/50' },
  brand: { card: 'to-violet-100/70 border-violet-100', icon: 'text-violet-500', halo: 'bg-violet-200/40' },
  warning: { card: 'to-orange-100/70 border-orange-100', icon: 'text-orange-500', halo: 'bg-orange-200/40' },
  success: { card: 'to-emerald-100/70 border-emerald-100', icon: 'text-emerald-500', halo: 'bg-emerald-200/40' },
  danger: { card: 'to-rose-100/70 border-rose-100', icon: 'text-rose-500', halo: 'bg-rose-200/40' },
}

/** Stat card: soft gradient, bold title, large value, round icon with a halo (same look as the other pages). */
export function StatCard({ label, value, hint, icon, tone = 'neutral' }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: CardTone }) {
  const t = CARD_TONE[tone]
  return (
    <div className={cn('flex h-full items-center justify-between gap-4 overflow-hidden rounded-3xl border bg-gradient-to-r from-white via-white px-7 py-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]', t.card)}>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold tracking-tight text-slate-900">{label}</p>
        <p className="mt-3 text-[30px] font-semibold leading-none tracking-tight tabular-nums text-slate-900">{value}</p>
        {hint && <div className="mt-3 text-[13px] leading-5 text-slate-500">{hint}</div>}
      </div>
      {icon && (
        <span className={cn('flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full', t.halo)}>
          <span className={cn('flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.15)] [&>svg]:h-5 [&>svg]:w-5', t.icon)}>{icon}</span>
        </span>
      )}
    </div>
  )
}

/** Softer, rounder form controls for the filters. */
export const SOFT_FIELDS = '[&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_input.field]:h-11 [&_select.field]:h-11'
/** Gives the shared cards drawn by BreakdownCards the same look. */
/** Slimmer, quieter ranked bars for the shared BarList (label + value row, thin track, small hint). */
export const BAR_SKIN = [
  '[&_ul]:space-y-6',
  '[&_li>div:first-child]:mb-2 [&_li>div:first-child]:text-[13px]',
  '[&_li>div:first-child>span:first-child]:text-slate-600',
  '[&_li>div:first-child>span:last-child]:font-semibold [&_li>div:first-child>span:last-child]:text-slate-900',
  '[&_li>div:nth-child(2)]:h-7 [&_li>div:nth-child(2)]:overflow-hidden [&_li>div:nth-child(2)]:rounded-full [&_li>div:nth-child(2)]:bg-slate-100',
  '[&_li>div:nth-child(2)>div]:h-7 [&_li>div:nth-child(2)>div]:rounded-full [&_li>div:nth-child(2)>div]:bg-slate-400 [&_li>div:nth-child(2)>div]:transition-all [&_li>div:nth-child(2)>div]:duration-500',
  '[&_li>p]:mt-1.5 [&_li>p]:text-[12px] [&_li>p]:text-slate-400',
].join(' ')

export const SKIN_EXTERNAL = '[&>div>div]:rounded-3xl [&>div>div]:border-slate-100 [&>div>div]:shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_32px_-20px_rgba(15,23,42,0.18)] [&>div>div>div:first-child]:border-b-0 [&>div>div>div:first-child]:px-7 [&>div>div>div:first-child]:pt-6 [&>div>div>div:last-child]:px-7 [&>div>div>div:last-child]:pb-7'

/** Admin brand violet used for the revenue chart. */
const CHART_COLOR = '#7C3AED'
const SEG = 7 // px height of one chart segment
const SEG_GAP = 3

/** Revenue per day as stacked, segmented bars (pale at the base, rich at the top) with axis, gridlines and a hover / focus tooltip. */
export function RevenueChart({ points, format: fmt, height = 176, ariaLabel }: {
  points: { label: string; value: number; details?: ReactNode }[]
  format: (value: number) => string
  height?: number
  ariaLabel: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(0, ...points.map((p) => p.value))
  const tickIdx = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])
  const hovered = active !== null ? points[active] : null
  const rightHalf = active !== null && active > (points.length - 1) / 2
  const grid = [0, 50, 100]

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <div className="flex gap-3">
        <div aria-hidden="true" className="relative w-16 shrink-0 text-right text-[11px] tabular-nums text-slate-400" style={{ height }}>
          {grid.map((g) => (
            <span key={g} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${g}%` }}>{max > 0 ? fmt(Math.round((max * g) / 100)) : g === 0 ? '0' : ''}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div role="img" aria-label={ariaLabel} className="relative flex items-end gap-[3px]" style={{ height }}>
            {grid.map((g) => (
              <div key={g} aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 border-t', g === 0 ? 'border-slate-200' : 'border-dashed border-slate-200/80')} style={{ bottom: `${g}%` }} />
            ))}
            {points.map((p, i) => {
              const px = max ? (p.value / max) * height : 0
              const n = p.value > 0 ? Math.max(1, Math.round(px / (SEG + SEG_GAP))) : 0
              return (
                <button
                  key={p.label + i}
                  type="button"
                  aria-label={`${p.label}: ${fmt(p.value)}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className={cn('relative z-[1] flex h-full min-w-0 flex-1 flex-col-reverse items-center rounded-md pb-px transition-colors focus:outline-none', active === i && 'bg-slate-100/80')}
                  style={{ gap: SEG_GAP }}
                >
                  {Array.from({ length: n }, (_, k) => (
                    <span key={k} className="block w-[70%] rounded-full" style={{ height: SEG, backgroundColor: CHART_COLOR, opacity: 0.28 + 0.72 * (n > 1 ? k / (n - 1) : 1) }} />
                  ))}
                </button>
              )
            })}
            {hovered && active !== null && (
              <div
                className={cn('pointer-events-none absolute top-2 z-10 w-max min-w-[10rem] rounded-xl border border-slate-100 bg-white px-3.5 py-3 text-xs shadow-[0_12px_32px_-8px_rgba(15,23,42,0.25)]', rightHalf ? '-translate-x-full' : '')}
                style={{ left: `calc(${((active + (rightHalf ? 0 : 1)) / points.length) * 100}% ${rightHalf ? '-' : '+'} 10px)` }}
              >
                <p className="text-[13px] font-semibold text-slate-900">{hovered.label}</p>
                <p className="mt-2 flex items-center justify-between gap-6 text-slate-600">
                  <span className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: CHART_COLOR }} />Revenue</span>
                  <span className="font-semibold tabular-nums text-slate-900">{fmt(hovered.value)}</span>
                </p>
                {hovered.details && <p className="mt-1.5 pl-5 text-slate-500">{hovered.details}</p>}
              </div>
            )}
          </div>
          <div className="relative mt-3 h-4 text-[11px] text-slate-500">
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
      </div>
    </div>
  )
}


export const REPORT_CARDS = `${SKIN_EXTERNAL} ${BAR_SKIN}`
