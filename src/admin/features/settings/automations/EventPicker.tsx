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
    <div className="overflow-hidden rounded-lg ring-1 ring-slate-200">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search events…"
          aria-label="Search events"
          className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
        {selected && !query && <span className="hidden shrink-0 text-xs text-slate-500 sm:inline">Selected: <strong className="text-slate-700">{selected.label}</strong></span>}
      </div>
      <div role="radiogroup" aria-label="Event" className="max-h-64 overflow-y-auto py-1">
        {groups.length === 0 && <p className="px-3 py-4 text-center text-sm text-slate-500">No event matches “{query}”.</p>}
        {groups.map(([subject, list]) => (
          <div key={subject}>
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{SUBJECT_LABELS[subject]}</p>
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
                    'flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors',
                    on ? 'bg-violet-50 font-medium text-violet-800' : 'text-slate-700 hover:bg-slate-50'
                  )}
                >
                  <span>{e.label}</span>
                  {on && <Check className="h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
