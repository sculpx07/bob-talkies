import type { ReactNode } from 'react'
import { EmptyState } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'

export interface BarListRow {
  key: string
  label: ReactNode
  value: number
  /** formatted value shown at the right */
  display: ReactNode
  hint?: ReactNode
}

/**
 * Ranked "filled" rows: each row is a pill whose violet fill runs as far as its value (the largest fills the row),
 * with the name and hint on top of the fill and the value, plus its share of the total, on the right.
 */
export function BarList({ rows, max, empty = 'Nothing in this period' }: { rows: BarListRow[]; max?: number; empty?: string }) {
  if (!rows.length) return <EmptyState title={empty} className="py-8" />
  const top = max ?? Math.max(1, ...rows.map((r) => r.value))
  const total = rows.reduce((n, r) => n + r.value, 0)
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => {
        const share = total > 0 ? Math.round((r.value / total) * 100) : 0
        const width = Math.min(100, (r.value / top) * 100)
        return (
          <li key={r.key} className="relative overflow-hidden rounded-2xl bg-zinc-100/70 dark:bg-white/[0.05]">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-2xl bg-[linear-gradient(90deg,#ddd6fe,#c4b5fd)] dark:bg-[linear-gradient(90deg,rgba(139,92,246,0.35),rgba(99,102,241,0.5))]"
              style={{ width: `${width}%`, minWidth: r.value > 0 ? 14 : 0 }}
            />
            <div className="relative flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#0f172b] dark:text-white">{r.label}</p>
                {r.hint && <p className="truncate text-[11.5px] text-slate-600 dark:text-slate-300">{r.hint}</p>}
              </div>
              <p className="shrink-0 text-right text-sm font-bold tabular-nums text-[#0f172b] dark:text-white">
                {r.display}
                {total > 0 && <span className="ml-2 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-white/10 dark:text-violet-200">{share}%</span>}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
