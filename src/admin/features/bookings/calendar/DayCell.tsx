import * as Popover from '@radix-ui/react-popover'
import { format, parseISO } from 'date-fns'
import { X } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { EntryCard } from './EntryCard'
import type { CalendarEntry } from './types'

/** Cards shown in a month cell before "+N more". */
const SHOWN = 2

/** The whole day in a scrolling list (opened from "+N more"). */
function DayList({ date, entries, onOpen, now }: { date: string; entries: CalendarEntry[]; onOpen: (e: CalendarEntry) => void; now: number }) {
  return (
    <div className="flex max-h-[26rem] w-[18rem] flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">{format(parseISO(date), 'EEE, d MMM yyyy')}</p>
        <span className="text-xs text-slate-400">{entries.length}</span>
        <Popover.Close className="focus-ring ml-auto rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close"><X className="h-4 w-4" /></Popover.Close>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-3 [scrollbar-width:thin]">
        {entries.map((e) => <EntryCard key={e.id} entry={e} onOpen={onOpen} now={now} />)}
      </div>
    </div>
  )
}

/** A month-grid day: its number, the first cards, and "+N more" for the rest. */
export function DayCell({ date, entries, outside, today, onOpen, onShowDay, now }: {
  date: string
  entries: CalendarEntry[]
  /** a day of the next / previous month */
  outside: boolean
  today: boolean
  onOpen: (e: CalendarEntry) => void
  onShowDay: (date: string) => void
  now: number
}) {
  const hidden = entries.length - SHOWN
  return (
    <div className={cn(
      'flex min-h-[9.5rem] min-w-0 flex-col gap-1.5 rounded-2xl border p-2',
      outside ? 'border-transparent bg-slate-50/70' : today ? 'border-violet-300 bg-white ring-2 ring-violet-100' : 'border-slate-200/80 bg-white',
    )}>
      <button
        type="button"
        onClick={() => onShowDay(date)}
        title="Open this day"
        className={cn(
          'focus-ring inline-flex h-7 min-w-[1.75rem] items-center justify-center self-end rounded-full px-1.5 text-[12.5px] font-semibold tabular-nums transition-colors',
          today ? 'bg-violet-600 text-white hover:bg-violet-700' : outside ? 'text-slate-300 hover:bg-slate-100' : 'text-slate-700 hover:bg-slate-100',
        )}
      >
        {parseISO(date).getDate()}
      </button>
      <div className={cn('flex min-w-0 flex-col gap-1.5', outside && 'opacity-60')}>
        {entries.slice(0, SHOWN).map((e) => <EntryCard key={e.id} entry={e} onOpen={onOpen} compact />)}
      </div>
      {hidden > 0 && (
        <Popover.Root>
          <Popover.Trigger className="focus-ring self-start rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold text-violet-700 hover:bg-violet-50">
            +{hidden} more
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content side="right" align="start" sideOffset={8} collisionPadding={16} className="z-40 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] data-[state=open]:animate-fade-in">
              <DayList date={date} entries={entries} onOpen={onOpen} now={now} />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </div>
  )
}

/** A week column: the day's heading and every card, scrolling inside the column. */
export function DayColumn({ date, entries, today, onOpen, onShowDay, now }: {
  date: string
  entries: CalendarEntry[]
  today: boolean
  onOpen: (e: CalendarEntry) => void
  onShowDay: (date: string) => void
  now: number
}) {
  const d = parseISO(date)
  return (
    <section className={cn('flex min-w-0 flex-col rounded-2xl border bg-white', today ? 'border-violet-300 ring-2 ring-violet-100' : 'border-slate-200/80')}>
      <button type="button" onClick={() => onShowDay(date)} className="focus-ring flex items-center gap-2.5 rounded-t-2xl border-b border-slate-100 px-3 py-3 text-left">
        <span className={cn('inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-full text-base font-semibold tabular-nums', today ? 'bg-violet-600 text-white' : 'text-slate-900')}>{d.getDate()}</span>
        <span className="min-w-0">
          <span className={cn('block text-[11px] font-semibold uppercase tracking-[0.14em]', today ? 'text-violet-600' : 'text-slate-400')}>{format(d, 'EEE')}</span>
          <span className="block text-xs text-slate-500">{entries.length || 'Nothing'}{entries.length ? ` ${entries.length === 1 ? 'entry' : 'entries'}` : ''}</span>
        </span>
      </button>
      <div className="max-h-[34rem] flex-1 space-y-2 overflow-y-auto p-2.5 [scrollbar-width:thin]">
        {entries.map((e) => <EntryCard key={e.id} entry={e} onOpen={onOpen} now={now} />)}
      </div>
    </section>
  )
}
