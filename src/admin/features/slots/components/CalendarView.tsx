import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { Ban, CalendarCheck, ChevronLeft, ChevronRight, Clapperboard, Clock, PlusCircle, UserX, Users, type LucideIcon } from 'lucide-react'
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
const ICON: Record<Look, LucideIcon> = { booked: CalendarCheck, held: Clock, tried: UserX, open: PlusCircle, blocked: Ban }
const ICON_COLOR: Record<Look, string> = { booked: 'text-violet-600', held: 'text-amber-500', tried: 'text-rose-500', open: 'text-emerald-500', blocked: 'text-slate-400' }
function StatusIcon({ look, className }: { look: Look; className?: string }) {
  const I = ICON[look]
  return <I aria-hidden="true" strokeWidth={2.25} className={cn('h-3.5 w-3.5 shrink-0', ICON_COLOR[look], className)} />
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
/** List view: one aligned table-style row per booking (time, theatre, details, guests). */
function EventRow({ e }: { e: Ev }) {
  const full = [e.range, e.theatre, ...e.lines, e.guests ? `${e.guests} guests` : ''].filter(Boolean).join(' · ')
  const cls = cn('group grid items-start gap-x-6 gap-y-1 border-t border-slate-100 px-6 py-3.5 first:border-t-0 md:grid-cols-[13rem_9rem_minmax(0,1fr)_6rem]', e.href && 'focus-ring')
  const body = (
    <>
      <p className="flex items-center gap-2.5 text-[13px] font-semibold tabular-nums text-slate-900">
        <StatusIcon look={e.look} className="h-4 w-4" />
        <span className="break-words">{e.range}</span>
      </p>
      <p className="break-words text-[13px] text-slate-500">{e.theatre}</p>
      <div className="min-w-0">
        {e.lines.map((l, i) => <p key={i} className={cn('break-words text-[13px] leading-5', i === 0 ? cn('font-medium', STATUS_TEXT[e.look]) : 'text-slate-400')}>{l}</p>)}
      </div>
      <p className="flex items-center gap-1.5 text-[12.5px] text-slate-400 md:justify-end">{e.guests ? <><Users className="h-3.5 w-3.5 shrink-0" />{e.guests} guests</> : null}</p>
    </>
  )
  return e.href ? <Link to={e.href} title={full} className={cls}>{body}</Link> : <div title={full} className={cls}>{body}</div>
}

/** Calendar-leaf date tile: month on top, big day number below. */
function DateLeaf({ date, today }: { date: string; today?: boolean }) {
  const d = parseISO(date)
  return (
    <span className="inline-flex w-12 shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-center leading-none shadow-sm">
      <span className={cn('py-1 text-[10px] font-semibold uppercase tracking-[0.12em]', today ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-500')}>{format(d, 'MMM')}</span>
      <span className="py-1.5 text-xl font-semibold tabular-nums text-slate-900">{format(d, 'd')}</span>
    </span>
  )
}

const CARD: Record<Look, string> = {
  booked: 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-[0_8px_18px_-10px_rgba(124,58,237,0.9)]',
  held: 'bg-gradient-to-br from-amber-400 to-amber-500 text-amber-950 shadow-[0_8px_18px_-10px_rgba(245,158,11,0.9)]',
  tried: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-[0_8px_18px_-10px_rgba(244,63,94,0.9)]',
  open: 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-[0_8px_18px_-10px_rgba(16,185,129,0.9)]',
  blocked: 'bg-slate-200 text-slate-500',
}
const SOFT: Record<Look, string> = {
  booked: 'bg-violet-50 text-violet-700 ring-violet-200',
  held: 'bg-amber-50 text-amber-700 ring-amber-200',
  tried: 'bg-rose-50 text-rose-700 ring-rose-200',
  open: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  blocked: 'bg-slate-100 text-slate-500 ring-slate-200',
}
const LOOK_LABEL: Record<Look, string> = { booked: 'Booked', held: 'Held, paying', tried: 'Tried, not booked', open: 'Open', blocked: 'Blocked' }

/** One slot as a filled card (same look as the bookings calendar): time, theatre, who. `compact` for the month grid. */
function EventCard({ e, compact }: { e: Ev; compact?: boolean }) {
  const full = [e.range, e.theatre, ...e.lines, e.guests ? `${e.guests} guests` : ''].filter(Boolean).join(' · ')
  const Icon = ICON[e.look]
  const cls = cn('focus-ring group block w-full min-w-0 rounded-xl text-left transition-all hover:-translate-y-px hover:brightness-105', compact ? 'px-2.5 py-2' : 'px-3 py-2.5', CARD[e.look])
  const body = (
    <>
      <p className={cn('font-semibold tabular-nums', compact ? 'truncate text-[11px]' : 'text-[12.5px] leading-4')}>{e.range}</p>
      <p className={cn('truncate opacity-90', compact ? 'text-[11px]' : 'text-[12px]')}>{e.theatre}</p>
      <p className={cn('mt-0.5 flex min-w-0 items-center gap-1 font-medium', compact ? 'text-[11px]' : 'text-[12.5px]')}>
        <Icon className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
        <span className="truncate">{e.lines[0]}</span>
      </p>
      {!compact && (
        <p className="mt-1 flex items-center gap-2 text-[11px] opacity-80">
          {e.guests ? <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{e.guests}</span> : null}
          {e.lines[1] ? <span className="truncate">{e.lines[1]}</span> : null}
        </p>
      )}
    </>
  )
  return e.href ? <Link to={e.href} title={full} className={cls}>{body}</Link> : <div title={full} className={cls}>{body}</div>
}

/**
 * Month / week calendar of a theatre's slots: bookings, holds and failed tries as coloured chips on each day,
 * open slots as green chips (click one to book it). Day and List reuse the board.
 */
export function CalendarView({ theatreId }: { /** only this theatre; all theatres when empty */ theatreId?: string }) {
  const [view, setView] = useState<View>('month')
  const [anchor, setAnchor] = useState(todayISO())
  const weekScroll = useRef<HTMLDivElement>(null) // Week view: sideways scroll of the day columns (presentation only)
  const nudgeWeek = (dir: 1 | -1) => weekScroll.current?.scrollBy({ left: dir * 260, behavior: 'smooth' })
  const [listPos, setListPos] = useState({ key: '', idx: 0 }) // List view: which date is on screen (presentation only)
  const period = periodFor(view, anchor)
  const grid = view === 'month' || view === 'week'
  const board = useBoard(period)
  const today = todayISO()

  const days = (board.data?.days ?? []).map((d) => ({ ...d, theatres: theatreId ? d.theatres.filter((t) => t.theatre.id === theatreId) : d.theatres }))
  const byDate = new Map(days.map((d) => [d.date, d]))
  const counts = days.flatMap((d) => eventsOf(d)).reduce<Record<Look, number>>((m, e) => ({ ...m, [e.look]: m[e.look] + 1 }), { booked: 0, held: 0, tried: 0, open: 0, blocked: 0 })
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
    <Card className="!overflow-hidden !rounded-[28px] !border-slate-200/80 !shadow-sm">
      <div className="space-y-4 border-b border-slate-100 px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <IconButton label="Previous" variant="secondary" className="!rounded-full" onClick={() => go(-1)}><ChevronLeft className="h-4 w-4" /></IconButton>
            <IconButton label="Next" variant="secondary" className="!rounded-full" onClick={() => go(1)}><ChevronRight className="h-4 w-4" /></IconButton>
            <h2 className="min-w-[11rem] px-1 text-xl font-semibold tracking-tight text-slate-900">{periodLabel(period)}</h2>
            <Button variant="secondary" size="sm" className="!rounded-full px-4" onClick={() => setAnchor(today)}>Today</Button>
          </div>
          <SegmentedControl<View> label="Calendar view" value={view} onChange={setView} options={VIEWS} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['booked', 'held', 'tried', 'open', 'blocked'] as const).map((k) => (
            <span key={k} className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1', SOFT[k], !counts[k] && 'opacity-50')}>
              <span className={cn('h-2 w-2 rounded-full', DOT[k])} aria-hidden="true" />
              {LOOK_LABEL[k]}
              <span className="tabular-nums">{counts[k]}</span>
            </span>
          ))}
          {view === 'week' && (
            <span className="ml-auto inline-flex items-center gap-2">
              <IconButton label="Scroll back" variant="secondary" className="!h-7 !w-7 !rounded-full" onClick={() => nudgeWeek(-1)}><ChevronLeft className="h-3.5 w-3.5" /></IconButton>
              <IconButton label="Scroll forward" variant="secondary" className="!h-7 !w-7 !rounded-full" onClick={() => nudgeWeek(1)}><ChevronRight className="h-3.5 w-3.5" /></IconButton>
            </span>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {board.error ? (
          <ErrorState error={board.error} retry={() => board.refetch()} />
        ) : board.isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">{Array.from({ length: 14 }, (_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}</div>
        ) : view === 'day' ? (
          (() => {
            const all = days[0] ? eventsOf(days[0]) : []
            const groups: Array<{ start: string; items: Ev[] }> = []
            all.forEach((e) => {
              const last = groups[groups.length - 1]
              if (last && last.start === e.start) last.items.push(e)
              else groups.push({ start: e.start, items: [e] })
            })
            return (
              <div className={cn(board.isPlaceholderData && 'opacity-60')}>
                {days[0] && (
                  <div className="mb-6 flex items-center gap-4">
                    <DateLeaf date={days[0].date} today={days[0].date === today} />
                    <div>
                      <p className="text-base font-semibold text-slate-900">{format(parseISO(days[0].date), 'EEEE')}{days[0].date === today && <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider text-violet-600">Today</span>}</p>
                      <p className="text-sm text-slate-500">{format(parseISO(days[0].date), 'd MMMM yyyy')}</p>
                    </div>
                  </div>
                )}
                {groups.map((g, gi) => (
                  <div key={g.start} className="grid gap-x-6 md:grid-cols-[6.5rem_minmax(0,1fr)]">
                    <div className="flex items-start gap-3 pb-2 md:flex-col md:items-end md:gap-0 md:pb-0 md:pr-1 md:pt-4">
                      <span className="text-[13px] font-semibold tabular-nums text-slate-900">{formatTime(g.start)}</span>
                    </div>
                    <div className={cn('relative grid gap-3 pb-8 sm:grid-cols-2 xl:grid-cols-3 md:border-l md:border-slate-200 md:pl-6', gi === groups.length - 1 && 'md:pb-0 pb-0')}>
                      <span aria-hidden="true" className="absolute -left-[5px] top-[22px] hidden h-2.5 w-2.5 rounded-full border-2 border-slate-300 bg-white md:block" />
                      {g.items.map((e) => <EventCard key={e.key} e={e} />)}
                    </div>
                  </div>
                ))}
                {!groups.length && <p className="col-span-full py-10 text-center text-sm text-slate-500">{days[0]?.theatres.length ? 'No slots run this day' : 'Nothing to show for this day.'}</p>}
              </div>
            )
          })()
        ) : view === 'list' ? (
          (() => {
            const dated = days.map((d) => ({ d, evs: eventsOf(d) })).filter(({ evs }) => evs.some((e) => e.look !== 'open' && e.look !== 'blocked'))
            if (!dated.length) return <p className="py-10 text-center text-sm text-slate-500">No bookings in this period.</p>
            const posKey = `${period.from}|${period.to}`
            const idx = Math.min(listPos.key === posKey ? listPos.idx : 0, dated.length - 1)
            const { d, evs } = dated[idx]
            const busy = evs.filter((e) => e.look !== 'open' && e.look !== 'blocked')
            const open = evs.length - busy.length
            const isToday = d.date === today
            const step = (n: number) => setListPos({ key: posKey, idx: Math.max(0, Math.min(dated.length - 1, idx + n)) })
            return (
              <div className={cn('overflow-hidden rounded-xl border border-slate-200/80 bg-white', board.isPlaceholderData && 'opacity-60')}>
                <section>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-6 py-3">
                    <div className="flex items-center gap-3.5">
                      <DateLeaf date={d.date} today={isToday} />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{format(parseISO(d.date), 'EEEE')}{isToday && <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider text-violet-600">Today</span>}</p>
                        <p className="text-xs text-slate-500">{format(parseISO(d.date), 'd MMMM yyyy')}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => showDay(d.date)} className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700/90 hover:text-emerald-800"><StatusIcon look="open" />{open} open · view day</button>
                  </div>
                  <div>{busy.map((e) => <EventRow key={e.key} e={e} />)}</div>
                </section>
                <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-3">
                  <Button variant="secondary" size="sm" className="!rounded-full pl-3" disabled={idx === 0} onClick={() => step(-1)}><ChevronLeft className="mr-1 h-4 w-4" />Previous</Button>
                  <span className="text-xs font-medium tabular-nums text-slate-400">{idx + 1} of {dated.length}</span>
                  <Button variant="secondary" size="sm" className="!rounded-full pr-3" disabled={idx === dated.length - 1} onClick={() => step(1)}>Next<ChevronRight className="ml-1 h-4 w-4" /></Button>
                </div>
              </div>
            )
          })()
        ) : view === 'week' ? (
          <div ref={weekScroll} className={cn('overflow-x-auto pb-1', board.isPlaceholderData && 'opacity-60')}>
            <div className="grid grid-flow-col auto-cols-[minmax(12.5rem,1fr)] gap-2.5">
              {cells.map((d) => {
                const date = iso(d)
                const evs = eventsOf(byDate.get(date))
                const busy = evs.filter((e) => e.look !== 'open' && e.look !== 'blocked')
                const open = evs.filter((e) => e.look === 'open').length
                const isToday = date === today
                return (
                  <section key={date} className={cn('flex min-w-0 flex-col rounded-2xl border bg-white', isToday ? 'border-violet-300 ring-2 ring-violet-100' : 'border-slate-200/80')}>
                    <button type="button" onClick={() => showDay(date)} className="focus-ring flex items-center gap-3 rounded-t-2xl border-b border-slate-100 px-4 py-3.5 text-left">
                      <span className={cn('inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-full px-1 text-base font-semibold tabular-nums', isToday ? 'bg-violet-600 text-white' : 'text-slate-900')}>{d.getDate()}</span>
                      <span className="min-w-0">
                        <span className={cn('block text-[11px] font-semibold uppercase tracking-[0.14em]', isToday ? 'text-violet-600' : 'text-slate-400')}>{format(d, 'EEEE')}</span>
                        <span className="block text-xs text-slate-500">{busy.length ? `${busy.length} ${busy.length === 1 ? 'booking' : 'bookings'}` : 'No bookings'}</span>
                      </span>
                    </button>
                    <div className="flex flex-1 flex-col gap-2 p-2.5">
                      {busy.slice(0, 2).map((e) => <EventCard key={e.key} e={e} />)}
                      {busy.length > 2 && <button type="button" onClick={() => showDay(date)} className="px-1 text-left text-xs font-medium text-slate-500 hover:text-violet-700">+{busy.length - 2} more</button>}
                    </div>
                    {open > 0 && (
                      <button type="button" onClick={() => showDay(date)} className="flex items-center gap-1.5 border-t border-slate-100 px-4 py-3 text-left text-xs text-emerald-700/90 hover:text-emerald-800">
                        <StatusIcon look="open" />{open} open
                      </button>
                    )}
                  </section>
                )
              })}
            </div>
          </div>
        ) : (
          <div>
            <div>
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-2 pb-2 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {Array.from({ length: 7 }, (_, i) => <div key={i} className={cn('px-2', i > 4 && 'text-violet-400')}>{format(addDays(startOfWeek(new Date(), WEEK), i), 'EEE')}</div>)}
            </div>
            <div className={cn('grid grid-cols-[repeat(7,minmax(0,1fr))] gap-2', board.isPlaceholderData && 'opacity-60')}>
              {cells.map((d) => {
                const date = iso(d)
                const evs = eventsOf(byDate.get(date))
                const busy = evs.filter((e) => e.look !== 'open' && e.look !== 'blocked')
                const open = evs.filter((e) => e.look === 'open').length
                const list = busy
                const shown = list.slice(0, 2)
                const hidden = list.length - shown.length
                const outside = view === 'month' && d.getMonth() !== month
                return (
                  <div key={date} className={cn('flex min-h-[9.5rem] min-w-0 flex-col gap-1.5 rounded-2xl border p-2', outside ? 'border-transparent bg-slate-50/70' : date === today ? 'border-violet-300 bg-white ring-2 ring-violet-100' : 'border-slate-200/80 bg-white')}>
                    <button type="button" onClick={() => showDay(date)} className={cn('focus-ring inline-flex h-7 min-w-[1.75rem] items-center justify-center self-end rounded-full px-1.5 text-[12.5px] font-semibold tabular-nums transition-colors', outside ? 'text-slate-300 hover:bg-slate-100' : date === today ? 'bg-violet-600 text-white hover:bg-violet-700' : 'text-slate-700 hover:bg-slate-100')}>
                      {d.getDate()}
                    </button>
                    <div className={cn('flex min-w-0 flex-col gap-1.5', outside && 'opacity-60')}>{shown.map((e) => <EventCard key={e.key} e={e} compact />)}</div>
                    {hidden > 0 && <button type="button" onClick={() => showDay(date)} className="self-start rounded-md px-1.5 py-0.5 text-left text-[11.5px] font-semibold text-violet-700 hover:bg-violet-50">+{hidden} more</button>}
                    {open > 0 && !outside && (
                      <button type="button" onClick={() => showDay(date)} className="mt-auto flex items-center gap-1.5 px-1.5 pt-2 text-left text-[11px] text-emerald-700/80 hover:text-emerald-800">
                        <StatusIcon look="open" />{open} open
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
