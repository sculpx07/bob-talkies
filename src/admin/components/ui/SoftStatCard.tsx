import type { ReactNode } from 'react'
import { Skeleton } from './States'

type CardTone = 'neutral' | 'brand' | 'warning' | 'success'
const CARD_TONE: Record<CardTone, { card: string; icon: string; halo: string }> = {
  neutral: { card: 'to-slate-100/80 border-slate-200/70', icon: 'text-slate-500', halo: 'bg-slate-200/50' },
  brand: { card: 'to-violet-100/70 border-violet-100', icon: 'text-violet-500', halo: 'bg-violet-200/40' },
  warning: { card: 'to-orange-100/70 border-orange-100', icon: 'text-orange-500', halo: 'bg-orange-200/40' },
  success: { card: 'to-emerald-100/70 border-emerald-100', icon: 'text-emerald-500', halo: 'bg-emerald-200/40' },
}

/** Display-only stat card: soft gradient, bold title, large value and a round icon with a halo. */
export function SoftStatCard({ label, value, hint, icon, loading, tone = 'neutral' }: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  loading?: boolean
  tone?: CardTone
}) {
  const t = CARD_TONE[tone]
  return (
    <div className={`flex h-full items-center justify-between gap-4 overflow-hidden rounded-3xl border bg-gradient-to-r from-white via-white px-7 py-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${t.card}`}>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold tracking-tight text-slate-900">{label}</p>
        <div className="mt-3">
          {loading ? <Skeleton className="h-9 w-28" /> : <p className="text-[30px] font-semibold leading-none tracking-tight tabular-nums text-slate-900">{value}</p>}
        </div>
        {hint && <p className="mt-3 text-[13px] leading-5 text-slate-500">{hint}</p>}
      </div>
      {icon && (
        <span className={`flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full ${t.halo}`}>
          <span className={`flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.15)] [&>svg]:h-5 [&>svg]:w-5 ${t.icon}`}>{icon}</span>
        </span>
      )}
    </div>
  )
}
