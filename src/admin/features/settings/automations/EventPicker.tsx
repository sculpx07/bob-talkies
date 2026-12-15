import { useMemo, useState } from 'react'
import { Check, Search } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { SUBJECT_LABELS } from './labels'
import type { RuleOptions, RuleSubject } from './types'

/**
 * The trigger event, as a searchable list grouped by subject (bookings, refunds …), inside the
 * form. The events come from the server, so new ones appear here by themselves.
 */
export function EventPicker({ events, value, onChange }: { events: RuleOptions['events']; value: string; onChange: (key: string) => void }) {
  const [query, setQuery] = useState('')
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const out: Partial<Record<RuleSubject, RuleOptions['events']>> = {}
    for (const e of events) {
      if (q && !`${e.label} ${SUBJECT_LABELS[e.subject]}`.toLowerCase().includes(q)) continue
      ;(out[e.subject] ??= []).push(e)
    }
    return Object.entries(out) as [RuleSubject, RuleOptions['events']][]
  }, [events, query])
  const selected = events.find((e) => e.key === value)

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 rounded-2xl bg-zinc-50 px-4 py-3 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-500 dark:bg-[#181e34]">
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search events…"
          aria-label="Search events"
          className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
        {selected && !query && <span className="hidden shrink-0 text-xs text-slate-500 sm:inline">Selected: <strong className="text-violet-700 dark:text-violet-300">{selected.label}</strong></span>}
      </div>
      <div role="radiogroup" aria-label="Event" className="space-y-5">
        {groups.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No event matches “{query}”.</p>}
        {groups.map(([subject, list]) => (
          <div key={subject}>
            <p className="mb-2 text-[13px] font-semibold text-slate-500">{SUBJECT_LABELS[subject]}</p>
            <div className="flex flex-wrap gap-2">
              {list.map((e) => {
                const on = e.key === value
                return (
                  <button
                    key={e.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onChange(e.key)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-left text-sm transition-colors',
                      on ? 'bg-violet-600 font-medium text-white shadow-[0_8px_18px_-8px_rgba(124,58,237,0.7)]' : 'bg-zinc-100 text-slate-700 hover:bg-violet-50 hover:text-violet-700 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/10'
                    )}
                  >
                    {on && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    {e.label}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
