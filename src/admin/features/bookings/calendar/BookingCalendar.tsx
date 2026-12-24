import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, Card, ErrorState, IconButton, SegmentedControl, Skeleton } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import { formatTime, todayISO } from '@/admin/lib/utils/date'
import { useNow } from '../utils'
import { useBookingCalendar } from './api'
import { DayCell, DayColumn } from './DayCell'
import { EntryCard } from './EntryCard'
import { EntryPanel } from './EntryPanel'
import { LOOK_ORDER, LOOKS, styleOf, type CalendarStyle } from './looks'
import { groupByDate, shiftAnchor, viewTitle, visibleDays, type CalendarView } from './period'
import type { CalendarEntry } from './types'

const VIEWS: Array<{ value: CalendarView; label: string }> = [
  { value: 'month', label: 'Month' }, { value: 'week', label: 'Week' }, { value: 'day', label: 'Day' },
]
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Legend that doubles as counts for what is on screen. */
function Legend({ entries }: { entries: CalendarEntry[] }) {
  const count = entries.reduce<Partial<Record<CalendarStyle, number>>>((m, e) => ({ ...m, [styleOf(e)]: (m[styleOf(e)] ?? 0) + 1 }), {})
  return (
    <div className="flex flex-wrap items-center gap-2">
      {LOOK_ORDER.map((look) => (
        <span key={look} className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1', LOOKS[look].soft, !count[look] && 'opacity-50')}>
          <span className={cn('h-2 w-2 rounded-full', LOOKS[look].dot)} aria-hidden="true" />
          {LOOKS[look].label}
          <span className="tabular-nums">{count[look] ?? 0}</span>
        </span>
      ))}
    </div>
  )
}

/** Theatre filter chips ("All" + one per theatre). */
function TheatreFilter({ theatres, value, onChange }: { theatres: Array<{ id: string; name: string }>; value: string; onChange: (id: string) => void }) {
  const chip = (id: string, label: string) => (
    <button
      key={id || 'all'}
      type="button"
      onClick={() => onChange(id)}
      className={cn(
        'focus-ring rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
        value === id ? 'bg-violet-600 text-white shadow-[0_6px_14px_-8px_rgba(124,58,237,0.9)]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80',
      )}
    >
      {label}
    </button>
  )
  return <div className="flex flex-wrap items-center gap-1.5">{chip('', 'All theatres')}{theatres.map((t) => chip(t.id, t.name))}</div>
}

/**
 * The bookings calendar: every booking (booked, held, completed, cancelled ...) and every slot
 * someone tried to book but did not finish, by month, week or day. One light request per view
 * (GET /bookings/calendar); clicking a card opens its details in a side panel.
 */
export function BookingCalendar() {
  const [view, setView] = useState<CalendarView>('month')
  const [anchor, setAnchor] = useState(todayISO())
  const [theatre, setTheatre] = useState('')
  const [open, setOpen] = useState<CalendarEntry | null>(null)
  const now = useNow()
  const today = todayISO()

  const days = visibleDays(view, anchor)
  const calendar = useBookingCalendar(days[0], days[days.length - 1], theatre)
  const entries = calendar.data?.entries ?? []
  const byDate = groupByDate(entries)
  const month = parseISO(anchor).getMonth()
  const showDay = (date: string) => { setAnchor(date); setView('day') }
  const dayEntries = (date: string) => byDate.get(date) ?? []

  return (
    <Card className="!overflow-hidden !rounded-[28px] !border-slate-200/80 !shadow-sm">
      <div className="space-y-4 border-b border-slate-100 px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <IconButton label="Previous" variant="secondary" className="!rounded-full" onClick={() => setAnchor(shiftAnchor(view, anchor, -1))}><ChevronLeft className="h-4 w-4" /></IconButton>
            <IconButton label="Next" variant="secondary" className="!rounded-full" onClick={() => setAnchor(shiftAnchor(view, anchor, 1))}><ChevronRight className="h-4 w-4" /></IconButton>
            <h2 className="min-w-[11rem] px-1 text-xl font-semibold tracking-tight text-slate-900">{viewTitle(view, anchor)}</h2>
            <Button variant="secondary" size="sm" className="!rounded-full px-4" onClick={() => setAnchor(today)}>Today</Button>
          </div>
          <SegmentedControl<CalendarView> label="Calendar view" value={view} onChange={setView} options={VIEWS} />
        </div>
        {calendar.data && <TheatreFilter theatres={calendar.data.theatres} value={theatre} onChange={setTheatre} />}
        <Legend entries={entries} />
      </div>

      <div className={cn('p-4 sm:p-6', calendar.isPlaceholderData && 'opacity-60 transition-opacity')}>
        {calendar.error ? (
          <ErrorState error={calendar.error} retry={() => calendar.refetch()} />
        ) : calendar.isLoading ? (
          <div className="grid grid-cols-7 gap-2">{Array.from({ length: 14 }, (_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>
        ) : view === 'month' ? (
          <div className="overflow-x-auto">
            <div className="min-w-[56rem]">
              <div className="grid grid-cols-7 gap-2 pb-2">
                {WEEKDAYS.map((d, i) => <p key={d} className={cn('px-2 text-[11px] font-semibold uppercase tracking-[0.14em]', i > 4 ? 'text-violet-400' : 'text-slate-400')}>{d}</p>)}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {days.map((date) => (
                  <DayCell
                    key={date}
                    date={date}
                    entries={dayEntries(date)}
                    outside={parseISO(date).getMonth() !== month}
                    today={date === today}
                    onOpen={setOpen}
                    onShowDay={showDay}
                    now={now}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : view === 'week' ? (
          <div className="overflow-x-auto pb-1">
            <div className="grid min-w-[70rem] grid-cols-7 gap-2.5">
              {days.map((date) => <DayColumn key={date} date={date} entries={dayEntries(date)} today={date === today} onOpen={setOpen} onShowDay={showDay} now={now} />)}
            </div>
          </div>
        ) : (
          <DayView date={anchor} entries={dayEntries(anchor)} onOpen={setOpen} now={now} />
        )}
      </div>

      <EntryPanel entry={open} onClose={() => setOpen(null)} />
    </Card>
  )
}

/** One day: a card per entry, grouped under its start time. */
function DayView({ date, entries, onOpen, now }: { date: string; entries: CalendarEntry[]; onOpen: (e: CalendarEntry) => void; now: number }) {
  if (!entries.length) return <p className="py-16 text-center text-sm text-slate-500">No bookings or attempts on {format(parseISO(date), 'EEEE, d MMMM')}.</p>
  // a timeline: by start time (the sort is stable, so bookings stay before tries at the same time)
  const byTime = [...entries].sort((x, y) => x.startTime.localeCompare(y.startTime))
  const groups = byTime.reduce<Array<{ time: string; items: CalendarEntry[] }>>((list, e) => {
    const last = list[list.length - 1]
    if (last && last.time === e.startTime) last.items.push(e)
    else list.push({ time: e.startTime, items: [e] })
    return list
  }, [])
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.time || 'none'} className="grid gap-x-6 gap-y-2 md:grid-cols-[6rem_minmax(0,1fr)]">
          <p className="pt-2.5 text-[13px] font-semibold tabular-nums text-slate-900 md:text-right">{g.time ? formatTime(g.time) : '—'}</p>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 md:border-l md:border-slate-200 md:pl-6">
            {g.items.map((e) => <EntryCard key={e.id} entry={e} onOpen={onOpen} now={now} />)}
          </div>
        </div>
      ))}
    </div>
  )
}
