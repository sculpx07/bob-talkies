import { Children, type ReactElement, type ReactNode } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { ErrorState, Skeleton } from './States'

/** Building blocks for card-style lists (instead of a table): filters on the page, sort pills, rows as cards. */

/** white pill fields with a thin outline, straight on the page background */
export const FILTER_LOOK = [
  '[&_input]:rounded-full [&_input]:border [&_input]:border-zinc-200/80 [&_input]:bg-white [&_input]:shadow-none [&_input]:text-[13px]',
  '[&_.field]:rounded-full [&_.field]:border [&_.field]:border-zinc-200/80 [&_.field]:bg-white [&_.field]:shadow-none [&_.field]:text-[13px]',
  '[&_button]:rounded-full',
  'dark:[&_input]:border-white/10 dark:[&_input]:bg-[#12172a] dark:[&_.field]:border-white/10 dark:[&_.field]:bg-[#12172a]',
].join(' ')

export const ROW_CARD = 'rounded-[28px] bg-white p-4 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_10px_28px_-20px_rgba(20,19,24,0.2)] dark:bg-[#12172a] dark:shadow-none ring-1 ring-zinc-200/70 dark:ring-white/[0.07] md:p-5'

export function SortPills({ sorts, sort, onChange }: { sorts: Array<{ field: string; label: string }>; sort: string; onChange: (sort: string) => void }) {
  const field = sort.replace(/^-/, '')
  const desc = sort.startsWith('-')
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Sort by</span>
      {sorts.map((x) => {
        const active = field === x.field
        return (
          <button key={x.field} type="button" onClick={() => onChange(active && !desc ? `-${x.field}` : x.field)} aria-pressed={active}
            className={cn('focus-ring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
              active ? 'bg-white text-violet-700 shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)] ring-1 ring-zinc-200/70 dark:bg-[#2a3354] dark:text-white dark:ring-0 dark:shadow-none' : 'bg-zinc-100 text-slate-600 hover:text-violet-700 dark:bg-[#181e34] dark:text-slate-300 dark:hover:text-white')}>
            {x.label}
            {active && (desc ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />)}
          </button>
        )
      })}
    </div>
  )
}

/** loading skeletons / error / empty / the rows as a list of cards */
export function CardList<T>({ rows, rowKey, loading, placeholder, error, onRetry, empty, render }: {
  rows: T[] | undefined
  rowKey: (r: T) => string
  loading: boolean
  placeholder?: boolean
  error: unknown
  onRetry: () => void
  empty: ReactNode
  render: (r: T) => ReactNode
}) {
  if (error) return <ErrorState error={error} retry={onRetry} />
  if (loading) return <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 !rounded-[28px]" />)}</div>
  if (!rows?.length) return <>{empty}</>
  return <ul className={cn('space-y-3', placeholder && 'opacity-60')}>{rows.map((r) => <li key={rowKey(r)}>{render(r)}</li>)}</ul>
}

/**
 * Two columns of cards on wide screens, each card only as tall as its content (no stretched empty boxes).
 * Children are placed one by one into the shorter column; give a child a `weight` prop (roughly its row count).
 */
export function TwoColumns({ children }: { children: ReactNode }) {
  const items = Children.toArray(children) as Array<ReactElement<{ weight?: number }>>
  const cols: [ReactElement[], ReactElement[]] = [[], []]
  const heights = [0, 0]
  items.forEach((el) => {
    const weight = el.props?.weight ?? 4
    const i = heights[0] <= heights[1] ? 0 : 1
    cols[i].push(el)
    heights[i] += weight + 2
  })
  return (
    <>
      {/* narrow screens: one column in the original order */}
      <div className="space-y-6 lg:hidden">{items}</div>
      <div className="hidden items-start gap-6 lg:grid lg:grid-cols-2">
        {cols.map((col, i) => <div key={i} className="min-w-0 space-y-6">{col}</div>)}
      </div>
    </>
  )
}
