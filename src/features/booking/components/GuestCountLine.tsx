import type { GuestCountSummary } from '@/lib/guestCount'
import { cn } from '@/lib/utils/cn'

/**
 * How the group counts, live, under the People / Kids counters (booking Details step and package
 * booking): "Counts as 10 of 10 guests · 9 people + 5 kids under 5 (= 1 guest)".
 */
export function GuestCountLine({ summary, extra, className }: { summary: GuestCountSummary; extra?: string | null; className?: string }) {
  return (
    <p role="status" aria-live="polite" className={cn('rounded-xl px-3 py-2 text-sm', className)} style={{ background: 'rgba(255,255,255,0.10)' }}>
      <strong>{summary.title}</strong>
      <span className="opacity-80">{' · '}{summary.detail}</span>
      {extra && <span className="block text-xs opacity-80">{extra}</span>}
      {summary.fullNote && <span className="block text-xs opacity-80">{summary.fullNote}</span>}
    </p>
  )
}
