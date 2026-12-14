import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Clapperboard, Users } from 'lucide-react'
import { ErrorState, Skeleton } from '@/admin/components/ui'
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

/** solid card like a calendar event: coloured block, white text */
const SOLID: Record<Look, string> = {
  booked: 'text-violet-700 hover:bg-white dark:text-violet-300 dark:hover:bg-white/10',
  held: 'text-amber-600 hover:bg-white dark:text-amber-300 dark:hover:bg-white/10',
  tried: 'text-rose-600 hover:bg-white dark:text-rose-300 dark:hover:bg-white/10',
  open: 'text-emerald-600 hover:bg-white dark:text-emerald-300 dark:hover:bg-white/10',
  blocked: 'text-slate-500 hover:bg-white dark:text-slate-400 dark:hover:bg-white/10',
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
  const cls = cn('block rounded-xl transition-colors', compact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2.5 text-xs', SOLID[e.look])
  const body = (
    <>
      <p className="font-bold tabular-nums leading-snug">{e.range}</p>
      <p className="mt-1 flex items-start gap-1.5 break-words font-semibold leading-snug"><Clapperboard className="mt-0.5 h-3 w-3 shrink-0 opacity-90" />{e.theatre}</p>
      {e.lines.map((l, i) => <p key={i} className={cn('mt-0.5 break-words leading-snug', i === 0 ? 'font-semibold' : 'opacity-80')}>{l}</p>)}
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
      {date === today && <span className="rounded-full bg-[#0f172b] px-2.5 py-0.5 text-[11px] font-semibold text-white dark:bg-white dark:text-[#0f172b]">Today</span>}
    </span>
  )

  return (
    <div className="rounded-[28px] bg-white p-5 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous" onClick={() => go(-1)} className="focus-ring flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-slate-600 hover:bg-zinc-200 dark:bg-white/[0.07] dark:text-slate-300"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" aria-label="Next" onClick={() => go(1)} className="focus-ring flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-slate-600 hover:bg-zinc-200 dark:bg-white/[0.07] dark:text-slate-300"><ChevronRight className="h-4 w-4" /></button>
          <button type="button" onClick={() => setAnchor(today)} className="focus-ring ml-1 h-10 rounded-full bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700">Today</button>
        </div>
        <h2 className="order-last w-full text-center font-display text-xl font-bold tracking-tight text-[#0f172b] dark:text-white sm:order-none sm:w-auto">{periodLabel(period)}</h2>
        <div role="tablist" aria-label="Calendar view" className="inline-flex gap-1 rounded-full bg-zinc-100 p-1 dark:bg-[#181e34]">
          {VIEWS.map((v) => (
            <button key={v.value} type="button" role="tab" aria-selected={view === v.value} onClick={() => setView(v.value)}
              className={cn('h-9 rounded-full px-4 text-sm font-semibold transition-colors', view === v.value ? 'bg-white text-violet-700 shadow-sm dark:bg-[#2a3354] dark:text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-200')}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {board.error ? (
          <ErrorState error={board.error} retry={() => board.refetch()} />
        ) : board.isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">{Array.from({ length: 14 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
        ) : view === 'day' ? (
          <div className={cn('grid gap-4 md:grid-cols-2 xl:grid-cols-3', board.isPlaceholderData && 'opacity-60')}>
            {days[0]?.theatres.map((t) => {
              const evs = eventsOf({ ...days[0], theatres: [t] })
              return (
                <section key={t.theatre.id} className="rounded-3xl bg-zinc-50 p-4 dark:bg-[#181e34]">
                  <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-[#0f172b] dark:text-white">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300"><Clapperboard className="h-4 w-4" /></span>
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
                <section key={d.date} className="flex flex-col gap-4 rounded-3xl bg-zinc-50 p-4 dark:bg-[#181e34] sm:flex-row sm:p-5">
                  <div className="flex shrink-0 items-center gap-3 sm:w-24 sm:flex-col sm:items-start sm:gap-1">
                    <span className={cn('flex h-14 w-14 flex-col items-center justify-center rounded-2xl leading-none', 'bg-white text-[#0f172b] dark:bg-white/10 dark:text-white')}>
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{format(parseISO(d.date), 'EEE')}</span>
                      <span className="mt-0.5 font-display text-xl font-bold tabular-nums">{format(parseISO(d.date), 'd')}</span>
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{format(parseISO(d.date), 'MMM yyyy')}</span>
                    <button type="button" onClick={() => showDay(d.date)} className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300">{open} open · view day</button>
                  </div>
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">{busy.map((e) => <EventCard key={e.key} e={e} />)}</div>
                </section>
              )
            })}
            {!days.some((d) => eventsOf(d).some((e) => e.look !== 'open' && e.look !== 'blocked')) && <p className="py-10 text-center text-sm text-slate-500">No bookings in this period.</p>}
          </div>
        ) : (
          <>
            <div className="mb-2 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300">
              {Array.from({ length: 7 }, (_, i) => <div key={i} className={i > 4 ? '!text-slate-400' : undefined}>{format(addDays(startOfWeek(new Date(), WEEK), i), 'EEE')}</div>)}
            </div>
            <div className={cn('grid grid-cols-7 gap-2', board.isPlaceholderData && 'opacity-60')}>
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
                  <div key={date} className={cn('flex min-h-[8rem] min-w-0 flex-col gap-2 rounded-3xl p-2.5', outside ? 'bg-transparent opacity-50' : d.getDay() === 0 || d.getDay() === 6 ? 'bg-zinc-100 dark:bg-[#1d2440]' : 'bg-zinc-50 dark:bg-[#181e34]', view === 'week' && 'min-h-[22rem]')}>
                    <button type="button" onClick={() => showDay(date)} className={cn('focus-ring flex h-7 min-w-7 items-center justify-center self-start rounded-full px-1.5 text-xs font-bold tabular-nums', date === today ? 'bg-[#0f172b] text-white shadow-[0_6px_14px_-4px_rgba(15,23,43,0.55)] dark:bg-white dark:text-[#0f172b]' : 'text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-white/10')}>
                      {d.getDate()}
                    </button>
                    {shown.map((e) => <EventCard key={e.key} e={e} compact />)}
                    {hidden > 0 && <button type="button" onClick={() => showDay(date)} className="text-left text-[11px] font-semibold text-violet-600 hover:underline dark:text-violet-300">+{hidden} more</button>}
                    {view === 'month' && open > 0 && !outside && (
                      <button type="button" onClick={() => showDay(date)} className="mt-auto flex items-center gap-1 text-left text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{open} open
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          {([['booked', 'Booked'], ['held', 'Held'], ['tried', 'Tried, not booked'], ['open', 'Open'], ['blocked', 'Blocked']] as const).map(([k, l]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className={cn('h-2.5 w-2.5 rounded-full', DOT[k])} />{l}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
