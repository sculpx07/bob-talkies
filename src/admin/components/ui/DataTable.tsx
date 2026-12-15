import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { EmptyState, ErrorState, Skeleton } from './States'

export interface Column<T> {
  /** unique key; also the sort field when `sortable` */
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  sortable?: boolean
  align?: 'left' | 'right' | 'center'
  /** e.g. "w-32" or "min-w-[12rem]" */
  className?: string
  /** hide below the md breakpoint */
  hideOnMobile?: boolean
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string
  loading?: boolean
  error?: unknown
  onRetry?: () => void
  /** current sort, e.g. "name" or "-createdAt" */
  sort?: string
  onSortChange?: (sort: string) => void
  onRowClick?: (row: T) => void
  empty?: ReactNode
  skeletonRows?: number
}

const alignClass = { left: 'text-left', right: 'text-right', center: 'text-center' }

/** Table with header sorting, row click, loading skeleton, empty and error states. */
export function DataTable<T>({
  columns, rows, rowKey, loading, error, onRetry, sort, onSortChange, onRowClick, empty, skeletonRows = 5,
}: DataTableProps<T>) {
  const sortField = sort?.replace(/^-/, '')
  const sortDesc = sort?.startsWith('-')

  const toggleSort = (key: string) => {
    if (!onSortChange) return
    onSortChange(sortField === key && !sortDesc ? `-${key}` : key)
  }

  if (error) return <ErrorState error={error} retry={onRetry} />

  return (
    <div className="no-scrollbar overflow-x-auto px-3 pb-2">
      <table className="w-full border-separate border-spacing-x-0 border-spacing-y-3 text-sm">
        <thead>
          <tr>
            {columns.map((col) => {
              const active = sortField === col.key
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (sortDesc ? 'descending' : 'ascending') : undefined}
                  className={cn(
                    'whitespace-nowrap px-5 pb-0 pt-1 text-[13px] font-semibold text-slate-500 dark:text-slate-400',
                    alignClass[col.align ?? 'left'],
                    col.hideOnMobile && 'hidden md:table-cell',
                    col.className,
                  )}
                >
                  {col.sortable && onSortChange ? (
                    <button type="button" onClick={() => toggleSort(col.key)} className="focus-ring inline-flex items-center gap-1 rounded hover:text-violet-900 dark:hover:text-white">
                      {col.header}
                      {active ? (sortDesc ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />) : <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {loading && !rows?.length
            ? Array.from({ length: skeletonRows }, (_, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={col.key} className={cn('px-5 py-4 border-y border-violet-100/80 bg-white transition-colors first:rounded-l-3xl first:border-l last:rounded-r-3xl last:border-r group-hover:border-violet-200 group-hover:bg-violet-50 dark:border-white/[0.06] dark:group-hover:border-violet-400/30 dark:group-hover:bg-white/[0.04]', col.hideOnMobile && 'hidden md:table-cell')}>
                    <Skeleton className="h-4 w-full max-w-[10rem]" />
                  </td>
                ))}
              </tr>
            ))
            : rows?.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn('group', onRowClick && 'cursor-pointer', loading && 'opacity-60')}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn('px-5 py-4 text-zinc-700 border-y border-violet-100/80 bg-white transition-colors first:rounded-l-3xl first:border-l last:rounded-r-3xl last:border-r group-hover:border-violet-200 group-hover:bg-violet-50 dark:border-white/[0.06] dark:group-hover:border-violet-400/30 dark:group-hover:bg-white/[0.04]', alignClass[col.align ?? 'left'], col.hideOnMobile && 'hidden md:table-cell', col.className)}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      {!loading && rows?.length === 0 && (empty ?? <EmptyState title="Nothing here yet" />)}
    </div>
  )
}
