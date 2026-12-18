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
const PILL: Record<Look, string> = {
  booked: 'text-slate-800',
  held: 'text-slate-800',
  tried: 'text-slate-800',
  open: 'text-slate-600',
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

/** Day timeline tile: a plain white tile with the theatre, time range, details and a status icon. */
function EventTile({ e }: { e: Ev }) {
  const full = [e.range, e.theatre, ...e.lines, e.guests ? `${e.guests} guests` : ''].filter(Boolean).join(' · ')
  const cls = cn('group block min-w-0 rounded-xl border border-slate-200/80 bg-white p-4', e.href && 'focus-ring')
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="break-words text-[14px] font-semibold leading-5 text-slate-900">{e.theatre}</p>
        <StatusIcon look={e.look} className="mt-0.5 h-4 w-4" />
      </div>
      <p className="mt-0.5 break-words text-[12.5px] tabular-nums text-slate-500">{e.range}</p>
      <div className="mt-3 space-y-0.5 border-t border-slate-100 pt-3">
        {e.lines.map((l, i) => <p key={i} className={cn('break-words text-[13px] leading-5', i === 0 ? cn('font-medium', STATUS_TEXT[e.look]) : 'text-slate-400')}>{l}</p>)}
        {e.guests ? <p className="flex items-center gap-1.5 pt-1 text-[12.5px] text-slate-400"><Users className="h-3.5 w-3.5 shrink-0" />{e.guests} guests</p> : null}
      </div>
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

/** Week column tile: time range, theatre and details in a small white tile. */
function EventMini({ e }: { e: Ev }) {
  const full = [e.range, e.theatre, ...e.lines, e.guests ? `${e.guests} guests` : ''].filter(Boolean).join(' · ')
  const cls = cn('group block min-w-0 rounded-lg border border-slate-200/80 bg-white p-3', e.href && 'focus-ring')
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="break-words text-[12.5px] font-semibold leading-4 tabular-nums text-slate-900">{e.range}</p>
        <StatusIcon look={e.look} />
      </div>
      <p className="mt-0.5 break-words text-[12px] text-slate-500">{e.theatre}</p>
      <div className="mt-2 space-y-0.5 border-t border-slate-100 pt-2">
        {e.lines.map((l, i) => <p key={i} className={cn('break-words text-[12px] leading-4', i === 0 ? cn('font-medium', STATUS_TEXT[e.look]) : 'text-slate-400')}>{l}</p>)}
        {e.guests ? <p className="flex items-center gap-1.5 pt-0.5 text-[11.5px] text-slate-400"><Users className="h-3 w-3 shrink-0" />{e.guests} guests</p> : null}
      </div>
    </>
  )
  return e.href ? <Link to={e.href} title={full} className={cls}>{body}</Link> : <div title={full} className={cls}>{body}</div>
}

function EventCard({ e, compact }: { e: Ev; compact?: boolean }) {
  const full = [e.range, e.theatre, ...e.lines, e.guests ? `${e.guests} guests` : ''].filter(Boolean).join(' · ')
  if (compact) {
    const pill = cn('focus-ring group mb-1 flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] leading-4 transition-colors', PILL[e.look])
    const inner = (
      <>
        <StatusIcon look={e.look} />
        <span className="shrink-0 font-semibold tabular-nums">{formatTime(e.start)}</span>
        <span className="min-w-0 truncate opacity-80">{e.lines[0]}</span>
      </>
    )
    return e.href ? <Link to={e.href} title={full} className={pill}>{inner}</Link> : <div title={full} className={pill}>{inner}</div>
  }
  const cls = cn('group block border-t border-slate-100 rounded-lg px-2 py-2.5 first:border-t-0 transition-colors hover:bg-slate-50', e.href && 'focus-ring')
  const t = 'break-words'
  const body = (
    <>
      <p className="flex items-start gap-2">
        <StatusIcon look={e.look} className="mt-px" />
        <span className="break-words text-[12px] font-semibold leading-4 tabular-nums text-slate-900">{e.range}</span>
      </p>
      <div className="pl-[14px]">
        <p className={cn('mt-0.5 text-[11.5px] text-slate-500', t)}>{e.theatre}</p>
        {e.lines.map((l, i) => <p key={i} className={cn('text-[11.5px] leading-4', t, i === 0 ? cn('mt-0.5 font-medium', STATUS_TEXT[e.look]) : 'text-slate-400')}>{l}</p>)}
        {e.guests ? <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400"><Users className="h-3 w-3 shrink-0" />{e.guests} guests</p> : null}
      </div>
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
    <Card className="!overflow-hidden !rounded-2xl !border-slate-200/80 !shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
        <div className="flex flex-wrap items-center gap-3">
          <IconButton label="Previous" variant="secondary" className="!rounded-full" onClick={() => go(-1)}><ChevronLeft className="h-4 w-4" /></IconButton>
          <IconButton label="Next" variant="secondary" className="!rounded-full" onClick={() => go(1)}><ChevronRight className="h-4 w-4" /></IconButton>
          <h2 className="min-w-[10rem] px-1 text-xl font-semibold tracking-tight text-slate-900">{periodLabel(period)}</h2>
          <Button variant="secondary" size="sm" className="!rounded-full px-4" onClick={() => setAnchor(today)}>Today</Button>
        </div>
        <SegmentedControl<View> label="Calendar view" value={view} onChange={setView} options={VIEWS} />
        <div className="flex basis-full flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs text-slate-400">
          {([['booked', 'Booked'], ['held', 'Held'], ['tried', 'Tried, not booked'], ['open', 'Open'], ['blocked', 'Blocked']] as const).map(([k, l]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><StatusIcon look={k} />{l}</span>
          ))}
          {view === 'week' && (
            <span className="ml-auto inline-flex items-center gap-2">
              <IconButton label="Scroll back" variant="secondary" className="!h-7 !w-7 !rounded-full" onClick={() => nudgeWeek(-1)}><ChevronLeft className="h-3.5 w-3.5" /></IconButton>
              <IconButton label="Scroll forward" variant="secondary" className="!h-7 !w-7 !rounded-full" onClick={() => nudgeWeek(1)}><ChevronRight className="h-3.5 w-3.5" /></IconButton>
            </span>
          )}
        </div>
      </div>

      <div className="p-6">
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
                      {g.items.map((e) => <EventTile key={e.key} e={e} />)}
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
            <div className="grid grid-flow-col auto-cols-[minmax(12.5rem,1fr)] gap-3">
              {cells.map((d) => {
                const date = iso(d)
                const evs = eventsOf(byDate.get(date))
                const busy = evs.filter((e) => e.look !== 'open' && e.look !== 'blocked')
                const open = evs.filter((e) => e.look === 'open').length
                const isToday = date === today
                return (
                  <section key={date} className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white">
                    <button type="button" onClick={() => showDay(date)} className="focus-ring flex items-center gap-3 rounded-t-2xl border-b border-slate-100 px-4 py-3.5 text-left">
                      <span className={cn('inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-full px-1 text-base font-semibold tabular-nums', isToday ? 'bg-violet-600 text-white' : 'text-slate-900')}>{d.getDate()}</span>
                      <span className="min-w-0">
                        <span className={cn('block text-[11px] font-semibold uppercase tracking-[0.14em]', isToday ? 'text-violet-600' : 'text-slate-400')}>{format(d, 'EEEE')}</span>
                        <span className="block text-xs text-slate-500">{busy.length ? `${busy.length} ${busy.length === 1 ? 'booking' : 'bookings'}` : 'No bookings'}</span>
                      </span>
                    </button>
                    <div className="flex flex-1 flex-col gap-2 p-3">
                      {busy.slice(0, 2).map((e) => <EventMini key={e.key} e={e} />)}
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
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-2 pb-3 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {Array.from({ length: 7 }, (_, i) => <div key={i} className={cn('px-2.5', i > 4 && 'text-slate-300')}>{format(addDays(startOfWeek(new Date(), WEEK), i), 'EEE')}</div>)}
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
                  <div key={date} className={cn('flex min-h-[8.5rem] min-w-0 flex-col rounded-xl border px-2.5 pb-2.5 pt-2.5', outside ? 'border-transparent bg-slate-50/60' : date === today ? 'border-violet-300 bg-white ring-1 ring-violet-200' : 'border-slate-200/80 bg-white')}>
                    <button type="button" onClick={() => showDay(date)} className={cn('focus-ring mb-1.5 inline-flex h-7 min-w-[1.75rem] items-center justify-center self-start rounded-full px-1 text-[13px] tabular-nums transition-colors', outside ? 'text-slate-300' : date === today ? 'bg-violet-600 font-semibold text-white hover:bg-violet-700' : 'font-medium text-slate-700 hover:bg-slate-100')}>
                      {d.getDate()}
                    </button>
                    {shown.map((e) => <EventCard key={e.key} e={e} compact />)}
                    {hidden > 0 && <button type="button" onClick={() => showDay(date)} className="mt-0.5 px-1.5 text-left text-[11px] font-medium text-slate-500 hover:text-violet-700">+{hidden} more</button>}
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
