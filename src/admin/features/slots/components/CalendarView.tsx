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
const STATUS_TEXT: Record<Look, string> = {
  booked: 'text-slate-900',
  held: 'text-amber-700',
  tried: 'text-rose-600',
  open: 'text-emerald-700',
  blocked: 'text-slate-400',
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

/** Event row: a small status dot, the time range, theatre and who. Plain text on white, no box. */
function EventCard({ e, compact }: { e: Ev; compact?: boolean }) {
  const cls = cn('group block border-t border-slate-100 px-1 py-2.5 first:border-t-0 transition-colors hover:bg-slate-50/70', e.href && 'focus-ring')
  const t = 'break-words'
  const body = (
    <>
      <p className="flex items-start gap-2">
        <span aria-hidden="true" className={cn('mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full', DOT[e.look])} />
        <span className="break-words text-[12px] font-semibold leading-4 tabular-nums text-slate-900">{e.range}</span>
      </p>
      <div className="pl-[14px]">
        <p className={cn('mt-0.5 text-[11.5px] text-slate-500', t)}>{e.theatre}</p>
        {e.lines.map((l, i) => <p key={i} className={cn('text-[11.5px] leading-4', t, i === 0 ? cn('mt-0.5 font-medium', STATUS_TEXT[e.look]) : 'text-slate-400')}>{l}</p>)}
        {e.guests ? <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400"><Users className="h-3 w-3 shrink-0" />{e.guests} guests</p> : null}
      </div>
    </>
  )
  const full = [e.range, e.theatre, ...e.lines, e.guests ? `${e.guests} guests` : ''].filter(Boolean).join(' · ')
  return e.href ? <Link to={e.href} title={full} className={cls}>{body}</Link> : <div title={full} className={cls}>{body}</div>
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
    <Card className="!rounded-xl !border-slate-200 !shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 pb-3 pt-6">
        <div className="flex flex-wrap items-center gap-3">
          <IconButton label="Previous" variant="secondary" className="!rounded-full" onClick={() => go(-1)}><ChevronLeft className="h-4 w-4" /></IconButton>
          <IconButton label="Next" variant="secondary" className="!rounded-full" onClick={() => go(1)}><ChevronRight className="h-4 w-4" /></IconButton>
          <h2 className="px-1 text-lg font-semibold tracking-tight text-slate-900">{periodLabel(period)}</h2>
          <Button variant="secondary" size="sm" className="!rounded-full px-4" onClick={() => setAnchor(today)}>Today</Button>
        </div>
        <SegmentedControl<View> label="Calendar view" value={view} onChange={setView} options={VIEWS} />
      </div>

      <div className="p-6 pt-3">
        {board.error ? (
          <ErrorState error={board.error} retry={() => board.refetch()} />
        ) : board.isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">{Array.from({ length: 14 }, (_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}</div>
        ) : view === 'day' ? (
          <div className={cn('grid gap-4 md:grid-cols-2 xl:grid-cols-3', board.isPlaceholderData && 'opacity-60')}>
            {days[0]?.theatres.map((t) => {
              const evs = eventsOf({ ...days[0], theatres: [t] })
              return (
                <section key={t.theatre.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Clapperboard className="h-4 w-4 text-slate-400" />
                    {t.theatre.name}
                  </h3>
                  <div>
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
                <section key={d.date} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
                  <div className="flex shrink-0 items-center gap-3 sm:w-24 sm:flex-col sm:items-start sm:gap-1">
                    <span className={'flex h-14 w-14 flex-col items-center justify-center rounded-lg border border-slate-200 bg-white leading-none text-slate-900'}>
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
          <div>
            <div>
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] pb-2 text-left text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
              {Array.from({ length: 7 }, (_, i) => <div key={i} className={cn('px-2.5', i > 4 && 'text-slate-300')}>{format(addDays(startOfWeek(new Date(), WEEK), i), 'EEE')}</div>)}
            </div>
            <div className={cn('grid grid-cols-[repeat(7,minmax(0,1fr))] border-l border-t border-slate-200', board.isPlaceholderData && 'opacity-60')}>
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
                  <div key={date} className={cn('flex min-h-[8rem] min-w-0 flex-col border-b border-r border-slate-200 px-2.5 pb-2 pt-3', outside ? 'bg-slate-50/60' : 'bg-white', view === 'week' && 'min-h-[22rem]')}>
                    <button type="button" onClick={() => showDay(date)} className={cn('focus-ring mb-1 inline-flex self-start rounded text-xs tabular-nums hover:text-slate-900', outside ? 'text-slate-300' : date === today ? 'font-bold text-slate-900' : 'font-medium text-slate-500')}>
                      {d.getDate()}
                    </button>
                    {shown.map((e) => <EventCard key={e.key} e={e} compact />)}
                    {hidden > 0 && <button type="button" onClick={() => showDay(date)} className="mt-1 text-left text-[11px] font-medium text-slate-500 hover:text-slate-900">+{hidden} more</button>}
                    {view === 'month' && open > 0 && !outside && (
                      <button type="button" onClick={() => showDay(date)} className="mt-auto flex items-center gap-1.5 pt-2 text-left text-[11px] text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{open} open
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            </div>
          </div>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          {([['booked', 'Booked'], ['held', 'Held'], ['tried', 'Tried, not booked'], ['open', 'Open'], ['blocked', 'Blocked']] as const).map(([k, l]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className={cn('h-2.5 w-2.5 rounded-full', DOT[k])} />{l}</span>
          ))}
        </div>
      </div>
    </Card>
  )
}
