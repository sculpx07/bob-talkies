import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Pagination as PaginationInfo } from '@/admin/types/api'
import { cn } from '@/admin/lib/utils/cn'

const pill = 'focus-ring inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-all disabled:pointer-events-none disabled:opacity-40'

/** "Showing 21-40 of 132" with previous / next. */
export function Pagination({ pagination, onPageChange }: { pagination?: PaginationInfo; onPageChange: (page: number) => void }) {
  if (!pagination || pagination.total === 0) return null
  const { page, limit, total, totalPages } = pagination
  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-[#62748e] dark:text-slate-400">
      <p>
        Showing <span className="font-semibold text-[#0f172b] dark:text-white">{from}–{to}</span> of{' '}
        <span className="font-semibold text-[#0f172b] dark:text-white">{total}</span>
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={cn(pill, 'bg-zinc-100 text-slate-700 hover:bg-zinc-200 dark:bg-[#181e34] dark:text-slate-200 dark:hover:bg-[#222a46]')}
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="hidden rounded-full bg-violet-50 px-3.5 py-2 text-[13px] font-semibold tabular-nums text-violet-700 dark:bg-violet-500/15 dark:text-violet-300 sm:inline">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className={cn(pill, 'bg-violet-600 text-white shadow-[0_8px_18px_-8px_rgba(109,40,217,0.7)] hover:bg-violet-700 dark:shadow-none')}
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
