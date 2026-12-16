import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Clapperboard, Users } from 'lucide-react'
import { Button, Card, ErrorState, IconButton, SegmentedControl, Skeleton } from '@/admin/components/ui'
import { useBoard } from '@/admin/features/bookings/api'
import { dayPeriod, monthPeriod, periodLabel, shiftPeriod, weekPeriod, type BoardPeriod } from '@/admin/features/bookings/boardPeriod'
import type { DayBoard } from '@/admin/features/bookings/types'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate, formatTime, todayISO } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'

type View = 'month' | 'week' | 'day' | 'list'
const VIEWS: Array<{ value: View; label: string }> = [
  { value: 'month', label: 'Month' }, { value: 'week', label: 'Week' }, { value: 'day', label: 'Day' }, { value: 'list', label: 'List' },
]
const WEEK = { weekStartsOn: 1 } as const
const iso = (d: Date) => format(d, 'yyyy-MM-dd')

const periodFor = (view: View, anchor: string): BoardPeriod =>
  view === 'day' ? dayPeriod(anchor) : view === 'week' ? weekPeriod(anchor) : monthPeriod(anchor)

type Look = 'booked' | 'held' | 'tried' | 'open' | 'blocked'
type Ev = { key: string; date: string; start: string; range: string; theatre: string; lines: string[]; look: Look; href?: string; guests?: number }

/** bordered, tinted chip per kind of event */
const SOLID: Record<Look, string> = {
  booked: 'border-violet-300 bg-violet-50 text-violet-900 hover:border-violet-500',
  held: 'border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-500',
  tried: 'border-red-300 bg-red-50 text-red-900 hover:border-red-500',
  open: 'border-emerald-200 bg-emerald-50/60 text-emerald-900 hover:border-emerald-500',
  blocked: 'border-slate-200 bg-slate-100 text-slate-500',
}
const DOT: Record<Look, string> = { booked: 'bg-violet-600', held: 'bg-amber-500', tried: 'bg-rose-500', open: 'bg-emerald-500', blocked: 'bg-slate-400' }

function eventsOf(day: DayBoard | undefined): Ev[] {
  if (!day) return []
  const out: Ev[] = []
  day.theatres.forEach((t) => t.slots.forEach((s) => {
    const base = { key: s.id + t.theatre.id + day.date, date: day.date, start: s.startTime, range: `${formatTime(s.startTime)} – ${formatTime(s.endTime)}`, theatre: t.theatre.name }
    const tried = s.attempts ?? []
    if (s.booking) {
      out.push({ ...base, look: s.status === 'held' ? 'held' : 'booked', lines: [s.booking.customerName, `${s.booking.bookingNumber}`], guests: s.booking.guests, href: `/bookings/${s.booking.id}` })
    } else if (s.status === 'open') {
      const names = tried.map((a) => a.name || a.mobile || 'Visitor').join(', ')
      out.push({ ...base, look: tried.length ? 'tried' : 'open', lines: tried.length ? [`${tried.length} tried, not booked`, names] : ['Open slot', formatPaise(s.pricePaise)], href: `/bookings/new?theatre=${t.theatre.id}&date=${day.date}&slot=${s.id}` })
    } else {
      out.push({ ...base, look: 'blocked', lines: ['Blocked', s.blockReason ?? ''].filter(Boolean) })
    }
  }))
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.theatre.localeCompare(b.theatre))
}

/** Event card: time range, theatre, who. Every line wraps, nothing is cut off. */
function EventCard({ e, compact }: { e: Ev; compact?: boolean }) {
  const cls = cn('block rounded-lg border text-xs transition-colors', compact ? 'px-1.5 py-1' : 'px-2.5 py-2', SOLID[e.look])
  // on a booking or hold the first line is the customer's name
  const named = e.look === 'booked' || e.look === 'held'
  const body = (
    <>
      <p className="font-semibold tabular-nums leading-snug">{e.range}</p>
      <p className="mt-1 flex items-start gap-1.5 break-words font-semibold leading-snug"><Clapperboard className="mt-0.5 h-3 w-3 shrink-0 opacity-90" />{e.theatre}</p>
      {e.lines.map((l, i) => <p key={i} className={cn('mt-0.5 break-words leading-snug', i === 0 ? 'font-semibold' : 'opacity-80', i === 0 && named && 'text-sm font-medium')}>{l}</p>)}
      {e.guests ? <p className="mt-0.5 flex items-center gap-1.5 opacity-90"><Users className="h-3 w-3 shrink-0" />{e.guests} guests</p> : null}
    </>
  )
  return e.href ? <Link to={e.href} className={cn('focus-ring', cls)}>{body}</Link> : <div className={cls}>{body}</div>
}

/**
 * Month / week calendar of a theatre's slots: bookings, holds and failed tries as coloured chips on each day,
 * open slots as green chips (click one to book it). Day and List reuse the board.
 */
export function CalendarView({ theatreId }: { /** only this theatre; all theatres when empty */ theatreId?: string }) {
  const [view, setView] = useState<View>('month')
  const [anchor, setAnchor] = useState(todayISO())
  const period = periodFor(view, anchor)
  const grid = view === 'month' || view === 'week'
  const board = useBoard(period)
  const today = todayISO()

  const days = (board.data?.days ?? []).map((d) => ({ ...d, theatres: theatreId ? d.theatres.filter((t) => t.theatre.id === theatreId) : d.theatres }))
  const byDate = new Map(days.map((d) => [d.date, d]))
  const cells = view === 'month' || view === 'week'
    ? eachDayOfInterval({ start: startOfWeek(parseISO(period.from), WEEK), end: endOfWeek(parseISO(period.to), WEEK) })
    : []
  const go = (dir: 1 | -1) => setAnchor(shiftPeriod(period, dir).from)
  const showDay = (date: string) => { setAnchor(date); setView('day') }
  const month = parseISO(period.from).getMonth()

  const dayTitle = (date: string) => (
    <span className="flex items-center gap-2">
      {formatDate(date)}
      {date === today && <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">Today</span>}
    </span>
  )

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <IconButton label="Previous" variant="secondary" onClick={() => go(-1)}><ChevronLeft className="h-4 w-4" /></IconButton>
          <IconButton label="Next" variant="secondary" onClick={() => go(1)}><ChevronRight className="h-4 w-4" /></IconButton>
          <h2 className="text-sm font-medium text-slate-900">{periodLabel(period)}</h2>
          <Button variant="secondary" size="sm" onClick={() => setAnchor(today)}>Today</Button>
        </div>
        <SegmentedControl<View> label="Calendar view" value={view} onChange={setView} options={VIEWS} />
      </div>

      <div className="p-4">
        {board.error ? (
          <ErrorState error={board.error} retry={() => board.refetch()} />
        ) : board.isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">{Array.from({ length: 14 }, (_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}</div>
        ) : view === 'day' ? (
          <div className={cn('grid gap-4 md:grid-cols-2 xl:grid-cols-3', board.isPlaceholderData && 'opacity-60')}>
            {days[0]?.theatres.map((t) => {
              const evs = eventsOf({ ...days[0], theatres: [t] })
              return (
                <section key={t.theatre.id} className="rounded-lg border border-slate-200 p-3">
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Clapperboard className="h-4 w-4 text-slate-400" />
                    {t.theatre.name}
                  </h3>
                  <div className="space-y-2">
                    {evs.length ? evs.map((e) => <EventCard key={e.key} e={e} />) : <p className="py-4 text-center text-sm text-slate-400">No slots run this day</p>}
                  </div>
                </section>
              )
            })}
            {!days[0]?.theatres.length && <p className="col-span-full py-10 text-center text-sm text-slate-500">Nothing to show for this day.</p>}
          </div>
        ) : view === 'list' ? (
          <div className={cn('space-y-3', board.isPlaceholderData && 'opacity-60')}>
            {days.map((d) => ({ d, evs: eventsOf(d) })).filter(({ evs }) => evs.some((e) => e.look !== 'open' && e.look !== 'blocked')).map(({ d, evs }) => {
              const busy = evs.filter((e) => e.look !== 'open' && e.look !== 'blocked')
              const open = evs.length - busy.length
              return (
                <section key={d.date} className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row">
                  <div className="flex shrink-0 items-center gap-3 sm:w-24 sm:flex-col sm:items-start sm:gap-1">
                    <span className={'flex h-14 w-14 flex-col items-center justify-center rounded-lg bg-slate-100 leading-none text-slate-900'}>
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{format(parseISO(d.date), 'EEE')}</span>
                      <span className="mt-0.5 text-xl font-semibold tabular-nums">{format(parseISO(d.date), 'd')}</span>
                    </span>
                    <span className="text-xs font-medium text-slate-500">{format(parseISO(d.date), 'MMM yyyy')}</span>
                    <button type="button" onClick={() => showDay(d.date)} className="text-xs font-semibold text-violet-700 hover:underline">{open} open · view day</button>
                  </div>
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">{busy.map((e) => <EventCard key={e.key} e={e} />)}</div>
                </section>
              )
            })}
            {!days.some((d) => eventsOf(d).some((e) => e.look !== 'open' && e.look !== 'blocked')) && <p className="py-10 text-center text-sm text-slate-500">No bookings in this period.</p>}
          </div>
        ) : (
          <>
            <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
              {Array.from({ length: 7 }, (_, i) => <div key={i} className={i > 4 ? 'text-slate-400' : undefined}>{format(addDays(startOfWeek(new Date(), WEEK), i), 'EEE')}</div>)}
            </div>
            <div className={cn('grid grid-cols-7 gap-1', board.isPlaceholderData && 'opacity-60')}>
              {cells.map((d) => {
                const date = iso(d)
                const evs = eventsOf(byDate.get(date))
                const busy = evs.filter((e) => e.look !== 'open' && e.look !== 'blocked')
                const open = evs.filter((e) => e.look === 'open').length
                const list = view === 'week' ? evs : busy
                const shown = list.slice(0, view === 'week' ? 20 : 3)
                const hidden = list.length - shown.length
                const outside = view === 'month' && d.getMonth() !== month
                return (
                  <div key={date} className={cn('flex min-h-[7rem] min-w-0 flex-col gap-1 rounded-lg border border-slate-200 p-1.5', outside ? 'opacity-50' : d.getDay() === 0 || d.getDay() === 6 ? 'bg-slate-50' : '', view === 'week' && 'min-h-[22rem]')}>
                    <button type="button" onClick={() => showDay(date)} className={cn('focus-ring flex h-6 min-w-6 items-center justify-center self-start rounded-md px-1 text-xs font-semibold tabular-nums', date === today ? 'bg-violet-600 text-white' : 'text-slate-700 hover:bg-slate-100')}>
                      {d.getDate()}
                    </button>
                    {shown.map((e) => <EventCard key={e.key} e={e} compact />)}
                    {hidden > 0 && <button type="button" onClick={() => showDay(date)} className="text-left text-[11px] font-semibold text-violet-700 hover:underline">+{hidden} more</button>}
                    {view === 'month' && open > 0 && !outside && (
                      <button type="button" onClick={() => showDay(date)} className="mt-auto flex items-center gap-1 text-left text-[11px] font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{open} open
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
          {([['booked', 'Booked'], ['held', 'Held'], ['tried', 'Tried, not booked'], ['open', 'Open'], ['blocked', 'Blocked']] as const).map(([k, l]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className={cn('h-2.5 w-2.5 rounded-full', DOT[k])} />{l}</span>
          ))}
        </div>
      </div>
    </Card>
  )
}
