import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Clapperboard, Pin as PushPin, Users } from 'lucide-react'
import { ErrorState, Skeleton } from '@/admin/components/ui'
import { useBoard } from '@/admin/features/bookings/api'
import { dayPeriod, monthPeriod, periodLabel, shiftPeriod, weekPeriod, type BoardPeriod } from '@/admin/features/bookings/boardPeriod'
import type { DayBoard } from '@/admin/features/bookings/types'
import { cn } from '@/admin/lib/utils/cn'
import { formatTime, todayISO } from '@/admin/lib/utils/date'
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

/** one colour system for every view: a small map pin in the status colour, never a filled card */
const LOOKS: Record<Look, { label: string; pin: string; text: string; wash: string }> = {
  booked: { label: 'Booked', pin: 'text-violet-500', text: 'text-violet-600 dark:text-violet-300', wash: 'hover:bg-violet-50/70 dark:hover:bg-violet-500/10' },
  held: { label: 'Held', pin: 'text-amber-400', text: 'text-amber-600 dark:text-amber-300', wash: 'hover:bg-amber-50/70 dark:hover:bg-amber-500/10' },
  tried: { label: 'Tried, not booked', pin: 'text-rose-400', text: 'text-rose-500 dark:text-rose-300', wash: 'hover:bg-rose-50/70 dark:hover:bg-rose-500/10' },
  open: { label: 'Open', pin: 'text-emerald-400', text: 'text-emerald-600 dark:text-emerald-300', wash: 'hover:bg-emerald-50/70 dark:hover:bg-emerald-500/10' },
  blocked: { label: 'Blocked', pin: 'text-slate-300 dark:text-slate-500', text: 'text-slate-400 dark:text-slate-500', wash: '' },
}

/** the booking marker: a small tilted push-pin in the status colour */
const Pin = ({ look, className }: { look: Look; className?: string }) => (
  <PushPin aria-hidden="true" fill="currentColor" fillOpacity={0.22} className={cn('shrink-0 rotate-[28deg]', LOOKS[look].pin, className)} strokeWidth={2.25} />
)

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

/**
 * One booking in the grid views. Row 1: pin, time (never wraps) and, outside the narrow month cells, the status.
 * Everything underneath (theatre, details, guests) starts exactly under the time, so the column edge is straight.
 */
function EventCard({ e, compact }: { e: Ev; compact?: boolean }) {
  const look = LOOKS[e.look]
  const details = e.lines.join(' · ')
  const cls = cn('block rounded-lg transition-colors', compact ? '-mx-2 px-2 py-2' : 'px-2.5 py-2', look.wash)
  const body = (
    <>
      <div className={cn('flex h-[18px] items-center', compact ? 'gap-1.5' : 'gap-2')}>
        <Pin look={e.look} className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
        <span className={cn('min-w-0 flex-1 whitespace-nowrap font-semibold tabular-nums leading-none text-slate-900 dark:text-white', compact ? 'text-[10.5px] tracking-tight' : 'text-[13px]')}>{e.range}</span>
        {!compact && <span className={cn('shrink-0 whitespace-nowrap text-[11px] font-medium leading-none', look.text)}>{look.label}</span>}
      </div>
      <div className={cn('mt-1 space-y-0.5', compact ? 'pl-[18px]' : 'pl-6')}>
        <p className={cn('break-words font-medium leading-[1.4] text-slate-700 dark:text-slate-200', compact ? 'text-[11px]' : 'text-[12.5px]')}>{e.theatre}</p>
        {details && <p className={cn('leading-[1.4] text-slate-500 dark:text-slate-400', compact ? 'text-[10.5px]' : 'text-[11.5px]', details.length <= 22 ? 'whitespace-nowrap' : 'break-words')}>{details}</p>}
        {e.guests ? <p className="flex items-center gap-1 text-[11px] leading-[1.35] text-slate-400"><Users className="h-3 w-3 shrink-0" />{e.guests} guests</p> : null}
      </div>
    </>
  )
  return e.href ? <Link to={e.href} className={cn('focus-ring', cls)}>{body}</Link> : <div className={cls}>{body}</div>
}

/**
 * One booking in the List view: a single aligned row. Columns line up from row to row:
 * pin · time · status · theatre · details. On a phone the columns stack under the time.
 */
function ListRow({ e }: { e: Ev }) {
  const look = LOOKS[e.look]
  const details = [...e.lines, e.guests ? `${e.guests} guests` : ''].filter(Boolean).join(' · ')
  const cls = cn('grid items-center gap-x-4 gap-y-0.5 rounded-lg px-3 py-2.5 transition-colors', 'grid-cols-[1rem_1fr] sm:grid-cols-[1rem_11.5rem_9rem_10rem_minmax(0,1fr)]', look.wash)
  const body = (
    <>
      <Pin look={e.look} className="h-4 w-4" />
      <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums leading-snug text-slate-900 dark:text-white">{e.range}</span>
      <span className={cn('col-start-2 whitespace-nowrap text-[12px] font-medium leading-snug sm:col-start-auto', look.text)}>{look.label}</span>
      <span className="col-start-2 text-[13px] font-medium leading-snug text-slate-700 dark:text-slate-200 sm:col-start-auto">{e.theatre}</span>
      <span className="col-start-2 min-w-0 text-[12px] leading-snug text-slate-500 dark:text-slate-400 sm:col-start-auto">{details}</span>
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

  return (
    <div className="rounded-[32px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_16px_40px_-28px_rgba(79,70,229,0.3)] dark:bg-[#12172a] dark:shadow-none sm:p-8">
      {/* toolbar: period title on the left, navigation and view switch on the right */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{periodLabel(period)}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Calendar view" className="inline-flex rounded-full bg-slate-100 p-0.5 dark:bg-white/[0.07]">
            {VIEWS.map((v) => (
              <button key={v.value} type="button" role="tab" aria-selected={view === v.value} onClick={() => setView(v.value)}
                className={cn('h-8 rounded-full px-4 text-[13px] font-medium transition-transform', view === v.value ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.12)] dark:bg-[#2a3354] dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400')}>
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous" onClick={() => go(-1)} className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" onClick={() => setAnchor(today)} className="focus-ring h-8 rounded-full px-3.5 text-[13px] font-medium text-violet-700 transition-colors hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-500/10">Today</button>
            <button type="button" aria-label="Next" onClick={() => go(1)} className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </div>

      <div className="mt-6">
        {board.error ? (
          <ErrorState error={board.error} retry={() => board.refetch()} />
        ) : board.isLoading ? (
          <div className="grid grid-cols-2 gap-px sm:grid-cols-4 lg:grid-cols-7">{Array.from({ length: 14 }, (_, i) => <Skeleton key={i} className="h-24 rounded-none" />)}</div>
        ) : view === 'day' ? (
          <div className={cn('grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-3', board.isPlaceholderData && 'opacity-60')}>
            {days[0]?.theatres.map((t) => {
              const evs = eventsOf({ ...days[0], theatres: [t] })
              return (
                <section key={t.theatre.id}>
                  <h3 className="mb-2 flex items-center gap-2 border-b border-slate-100 pb-2 text-[13px] font-semibold text-slate-900 dark:border-white/10 dark:text-white">
                    <Clapperboard className="h-4 w-4 text-violet-500" />
                    {t.theatre.name}
                  </h3>
                  <div className="space-y-1.5">
                    {evs.length ? evs.map((e) => <EventCard key={e.key} e={e} />) : <p className="py-6 text-center text-sm text-slate-400">No slots run this day</p>}
                  </div>
                </section>
              )
            })}
            {!days[0]?.theatres.length && <p className="col-span-full py-10 text-center text-sm text-slate-500">Nothing to show for this day.</p>}
          </div>
        ) : view === 'list' ? (
          <div className={cn('divide-y divide-slate-100 dark:divide-white/10', board.isPlaceholderData && 'opacity-60')}>
            {days.map((d) => ({ d, evs: eventsOf(d) })).filter(({ evs }) => evs.some((e) => e.look !== 'open' && e.look !== 'blocked')).map(({ d, evs }) => {
              const busy = evs.filter((e) => e.look !== 'open' && e.look !== 'blocked')
              const open = evs.length - busy.length
              return (
                <section key={d.date} className="flex flex-col gap-3 py-4 sm:flex-row sm:gap-8">
                  <div className="flex shrink-0 items-baseline gap-3 sm:w-36 sm:flex-col sm:items-start sm:gap-0.5">
                    <span className={cn('font-display text-3xl font-semibold leading-none tabular-nums', 'text-slate-900 dark:text-white')}>{format(parseISO(d.date), 'd')}</span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{format(parseISO(d.date), 'EEEE, MMM yyyy')}</span>
                    <button type="button" onClick={() => showDay(d.date)} className="text-xs font-medium text-violet-600 hover:underline dark:text-violet-300 sm:mt-1.5">{open} open · view day</button>
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">{busy.map((e) => <ListRow key={e.key} e={e} />)}</div>
                </section>
              )
            })}
            {!days.some((d) => eventsOf(d).some((e) => e.look !== 'open' && e.look !== 'blocked')) && <p className="py-10 text-center text-sm text-slate-500">No bookings in this period.</p>}
          </div>
        ) : (
          <>
            {/* month / week: one hairline grid, no boxed cells */}
                        <div className="grid grid-cols-7 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              {Array.from({ length: 7 }, (_, i) => <div key={i} className={cn('px-3.5', i > 4 && 'text-slate-400')}>{format(addDays(startOfWeek(new Date(), WEEK), i), 'EEE')}</div>)}
            </div>
            <div className={cn('grid grid-cols-7 overflow-hidden rounded-2xl border-l border-t border-slate-200/70 dark:border-white/10', board.isPlaceholderData && 'opacity-60')}>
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
                  <div
                    key={date}
                    className={cn(
                      'flex min-h-[9.5rem] min-w-0 flex-col gap-1 border-b border-r border-slate-200/70 px-3.5 py-2 dark:border-white/10',
                      outside && 'opacity-40',
                      view === 'week' && 'min-h-[26rem]',
                    )}
                  >
                    <button type="button" onClick={() => showDay(date)} className={cn('focus-ring mb-2 flex h-7 min-w-7 items-center justify-center self-start rounded-full px-1.5 text-[13px] font-medium tabular-nums', date === today ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10')}>
                      {d.getDate()}
                    </button>
                    <div className="space-y-3">{shown.map((e) => <EventCard key={e.key} e={e} compact />)}</div>
                    {hidden > 0 && <button type="button" onClick={() => showDay(date)} className="pl-2 text-left text-[11px] font-medium text-violet-600 hover:underline dark:text-violet-300">+{hidden} more</button>}
                    {view === 'month' && open > 0 && !outside && (
                      <button type="button" onClick={() => showDay(date)} className="mt-auto flex items-center gap-1.5 pl-1.5 text-left text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <Pin look="open" className="h-3 w-3" />{open} open
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          {([['booked', 'Booked'], ['held', 'Held'], ['tried', 'Tried, not booked'], ['open', 'Open'], ['blocked', 'Blocked']] as const).map(([k, l]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><Pin look={k} className="h-3.5 w-3.5" />{l}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
