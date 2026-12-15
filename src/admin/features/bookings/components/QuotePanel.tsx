import { AlertCircle, AlertTriangle } from 'lucide-react'
import { ErrorState, Skeleton } from '@/admin/components/ui'
import { Panel } from './FormCards'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'
import { OVERRIDABLE_ISSUES, type Quote } from '../quote'
import { advanceRuleText } from '../utils'

/** Live price: every line, GST, total, advance, and anything that blocks the booking. */
export function QuotePanel({ quote, loading, error, refreshing, title = 'Price', compareTotalPaise, emptyText = 'Pick a theatre, date and slot to see the price.' }: {
  quote?: Quote
  loading: boolean
  error?: unknown
  refreshing?: boolean
  title?: string
  /** an existing booking's total, to show the change */
  compareTotalPaise?: number
  emptyText?: string
}) {
  return (
    <Panel title={title} description={quote ? `${quote.isWeekend ? 'Weekend' : 'Weekday'} prices · GST ${quote.breakdown.gstPercent}%${quote.breakdown.pricesIncludeGst ? ' included' : ''}` : undefined}>
<div className={cn('space-y-3', refreshing && 'opacity-60 transition-opacity')}>
        {error ? (
          <ErrorState error={error} title="Could not price this" className="py-4" />
        ) : loading && !quote ? (
          <div className="space-y-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-4" />)}</div>
        ) : !quote ? (
          <p className="text-sm text-slate-500">{emptyText}</p>
        ) : (
          <>
            {quote.issues.length > 0 && (
              <ul className="space-y-1.5">
                {quote.issues.map((i) => (
                  <li key={i.code + i.message} className={cn('flex gap-2 rounded-xl px-3 py-2 text-xs', i.severity === 'error' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800')}>
                    {i.severity === 'error' ? <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                    <span>{i.message}{i.severity === 'error' && OVERRIDABLE_ISSUES.includes(i.code) && ' (staff can override)'}</span>
                  </li>
                ))}
              </ul>
            )}
            <ul className="divide-y divide-dashed divide-zinc-200 text-sm dark:divide-white/10">
              {quote.lineItems.map((l, idx) => (
                <li key={idx} className="flex justify-between gap-3 py-1.5">
                  <span className={cn('text-slate-600 dark:text-slate-300', l.paise < 0 && 'text-emerald-700 dark:text-emerald-400')}>{l.label}</span>
                  <span className={cn('font-medium tabular-nums text-[#0f172b] dark:text-white', l.paise < 0 && 'text-emerald-700 dark:text-emerald-400', l.included && 'text-slate-400 dark:text-slate-500')}>
                    {l.type === 'package_addon' ? 'Included' : <>{l.paise < 0 ? `−${formatPaise(-l.paise)}` : formatPaise(l.paise)}{l.included ? ' (incl.)' : ''}</>}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between rounded-2xl bg-[linear-gradient(135deg,#6d28d9,#4f46e5)] px-4 py-3.5 text-white shadow-[0_14px_28px_-14px_rgba(79,70,229,0.7)] dark:shadow-none">
              <span className="text-xs font-semibold uppercase tracking-wider text-violet-100">Total</span>
              <span className="font-display text-2xl font-bold tabular-nums">{formatPaise(quote.totalPaise)}</span>
            </div>
            {compareTotalPaise !== undefined && compareTotalPaise !== quote.totalPaise && (
              <p className="text-right text-xs text-slate-500">
                was {formatPaise(compareTotalPaise)} · {quote.totalPaise > compareTotalPaise ? '+' : '−'}{formatPaise(Math.abs(quote.totalPaise - compareTotalPaise))}
              </p>
            )}
            <div className="rounded-2xl bg-violet-50 px-4 py-3 text-xs text-slate-600 dark:bg-violet-500/10 dark:text-slate-300">
              Advance ({advanceRuleText(quote)}) <strong className="text-[#0f172b] dark:text-white">{formatPaise(quote.advancePaise)}</strong> · balance at venue {formatPaise(quote.balancePaise)}
            </div>
          </>
        )}
      </div>
</Panel>
  )
}
