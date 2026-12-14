import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { Card, ErrorState, Skeleton, StatusBadge, Switch } from '@/admin/components/ui'
import { SPECIAL_DATE_BADGE } from '@/admin/features/slots/utils'
import type { DaySchedule } from '@/admin/features/slots/types'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate, formatTime, todayISO } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { useBoard } from '../api'
import type { BoardPeriod } from '../boardPeriod'
import type { DayBoard } from '../types'
import { formatCountdown, useNow } from '../utils'
import { BoardPeriodPicker } from './BoardPeriodPicker'
import { SlotAttemptsModal, type AttemptedSlot } from './SlotAttemptsModal'

type BoardSlot = DaySchedule['slots'][number]
type SlotStatus = BoardSlot['status']

/** per-status look of a slot tile: surface, accent bar, small status label */
const slotLook: Record<SlotStatus, { tile: string; bar: string; tag: string; tagText: string }> = {
  open: {
    tile: 'bg-white ring-slate-200/90 hover:ring-emerald-400 hover:shadow-[0_10px_24px_-14px_rgba(16,185,129,0.6)] dark:bg-[#181e34] dark:ring-white/10',
    bar: 'bg-emerald-500', tag: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', tagText: 'Open',
  },
  held: {
    tile: 'bg-amber-50/70 ring-amber-200 dark:bg-amber-500/10 dark:ring-amber-400/25',
    bar: 'bg-amber-500', tag: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200', tagText: 'Held',
  },
  booked: {
    tile: 'bg-violet-50/70 ring-violet-200 hover:ring-violet-400 hover:shadow-[0_10px_24px_-14px_rgba(124,58,237,0.6)] dark:bg-violet-500/10 dark:ring-violet-400/25',
    bar: 'bg-violet-600', tag: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200', tagText: 'Booked',
  },
  blocked: {
    tile: 'bg-slate-50 ring-slate-200 dark:bg-white/[0.03] dark:ring-white/10',
    bar: 'bg-slate-300 dark:bg-slate-600', tag: 'bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300', tagText: 'Blocked',
  },
}
/** an open slot someone tried to book but did not finish */
const TRIED_LOOK = {
  tile: 'bg-rose-50/70 ring-rose-200 hover:ring-rose-400 hover:shadow-[0_10px_24px_-14px_rgba(244,63,94,0.55)] dark:bg-rose-500/10 dark:ring-rose-400/25',
  bar: 'bg-rose-500', tag: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200', tagText: 'Tried',
}

const triedCount = (slot: BoardSlot) => slot.attempts?.length ?? 0
/** "Priya, Ravi +2" */
const triedNames = (slot: BoardSlot) => {
  const names = (slot.attempts ?? []).map((a) => a.name || a.mobile || 'Visitor')
  return names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2}` : '')
}

/** Opens the list of people who tried to book a slot. */
type ShowAttempts = (slot: AttemptedSlot) => void

/** How many slots are open / held / booked / blocked across the given days, and how many someone tried to book. */
function countSlots(days: DayBoard[]): Record<SlotStatus | 'tried', number> {
  const counts = { open: 0, held: 0, booked: 0, blocked: 0, tried: 0 }
  days.forEach((d) => d.theatres.forEach((t) => t.slots.forEach((s) => {
    counts[s.status] += 1
    if (triedCount(s)) counts.tried += 1
  })))
  return counts
}

const hasBookings = (day: DayBoard) => day.theatres.some((t) => t.slots.some((s) => s.booking))

function CountPill({ n, label, dot, className }: { n: number; label: string; dot: string; className: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums', className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dot)} aria-hidden="true" />
      {n} {label}
    </span>
  )
}

function SlotCounts({ days }: { days: DayBoard[] }) {
  const c = countSlots(days)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <CountPill n={c.booked} label="booked" dot="bg-violet-600" className="bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" />
      <CountPill n={c.held} label="held" dot="bg-amber-500" className="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" />
      <CountPill n={c.open} label="open" dot="bg-emerald-500" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" />
      {c.blocked > 0 && <CountPill n={c.blocked} label="blocked" dot="bg-slate-400" className="bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300" />}
      {c.tried > 0 && <CountPill n={c.tried} label="tried, not booked" dot="bg-rose-500" className="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300" />}
    </div>
  )
}

function SlotCell({ slot, now, theatre, date, onShowAttempts }: {
  slot: BoardSlot
  now: number
  theatre: { id: string; name: string }
  date: string
  onShowAttempts: ShowAttempts
}) {
  const tried = triedCount(slot)
  const openAndTried = slot.status === 'open' && tried > 0
  const look = openAndTried ? TRIED_LOOK : slotLook[slot.status]
  const body = (
    <>
      <span className={cn('absolute inset-y-2.5 left-0 w-1 rounded-r-full', look.bar)} aria-hidden="true" />
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[13px] font-bold tabular-nums text-[#0f172b] dark:text-white">
          {formatTime(slot.startTime)}
          {slot.option && <span className="ml-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">· {slot.option}</span>}
        </p>
        {/* on a slot that is no longer open, a tag shows that others had tried for it */}
        {tried > 0 && slot.status !== 'open' ? (
          <span className="shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200" title={`Tried, not booked: ${triedNames(slot)}`}>{tried} tried</span>
        ) : (
          <span className={cn('shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', look.tag)}>{look.tagText}</span>
        )}
      </div>
      {slot.booking ? (
        <>
          <p className="mt-1.5 truncate text-sm font-semibold text-[#0f172b] dark:text-white">{slot.booking.customerName}</p>
          <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
            {slot.booking.guests} guests
            {slot.status === 'held' && slot.booking.holdExpiresAt && ` · hold ${formatCountdown(slot.booking.holdExpiresAt, now)}`}
          </p>
        </>
      ) : slot.status === 'blocked' ? (
        <p className="mt-1.5 flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400"><Lock className="h-3 w-3 shrink-0" />{slot.blockReason}</p>
      ) : (
        <>
          <p className="mt-1.5 font-display text-sm font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(slot.pricePaise)}</p>
          {tried > 0 && <p className="mt-0.5 truncate text-[11.5px] font-medium text-rose-700 dark:text-rose-300">{tried} tried · {triedNames(slot)}</p>}
        </>
      )}
    </>
  )
  const className = cn('relative block w-[10.5rem] shrink-0 overflow-hidden rounded-2xl py-2.5 pl-4 pr-3 text-left ring-1 transition-all', look.tile)
  if (slot.booking) {
    return <Link to={`/bookings/${slot.booking.id}`} className={cn('focus-ring', className)} title={`${slot.booking.bookingNumber} · ${slot.booking.status}`}>{body}</Link>
  }
  if (openAndTried) {
    // who tried, with call / WhatsApp / book this slot
    const show = () => onShowAttempts({
      theatreId: theatre.id, theatreName: theatre.name, date, slotId: slot.id, startTime: slot.startTime, open: true, attempts: slot.attempts ?? [],
    })
    return <button type="button" onClick={show} className={cn('focus-ring', className)} title="Someone tried to book this slot: see who">{body}</button>
  }
  if (slot.status === 'open') {
    // an open slot starts a booking for exactly this theatre, date and slot
    return (
      <Link to={`/bookings/new?theatre=${theatre.id}&date=${date}&slot=${slot.id}`} className={cn('focus-ring hover:-translate-y-0.5', className)} title="Book this slot">
        {body}
      </Link>
    )
  }
  return <div className={className}>{body}</div>
}

/** One day: a row per theatre with its slots. */
function TheatreRows({ day, now, onShowAttempts }: { day: DayBoard; now: number; onShowAttempts: ShowAttempts }) {
  return (
    <ul className="space-y-4 px-6 py-4">
      {day.theatres.map((t) => (
        <li key={t.theatre.id} className="flex flex-col gap-3 rounded-2xl bg-[#f7f8fc] p-3.5 ring-1 ring-zinc-200/60 dark:bg-white/[0.03] dark:ring-white/[0.06] lg:flex-row lg:items-start">
          <div className="flex w-full shrink-0 items-center gap-3 lg:w-44">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#7c3aed,#4f46e5)] font-display text-sm font-bold text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.6)]">
              {t.theatre.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-[#0f172b] dark:text-white">{t.theatre.name}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1">
                {!t.theatre.isActive && <span className="text-xs font-medium text-red-600">Inactive</span>}
                {t.dayBlocked && <span className="text-xs text-slate-500">Closed: {t.dayBlocked.reason}</span>}
                {t.specialDate && <StatusBadge status={t.specialDate.type} map={SPECIAL_DATE_BADGE} />}
                {t.theatre.isActive && !t.dayBlocked && !t.specialDate && <span className="text-xs text-slate-400">{t.slots.length} slot{t.slots.length === 1 ? '' : 's'}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {t.slots.length
              ? t.slots.map((s) => <SlotCell key={s.id} slot={s} now={now} theatre={t.theatre} date={day.date} onShowAttempts={onShowAttempts} />)
              : <p className="py-2 text-sm text-slate-400">No slots run this day</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * Every theatre's slots for a day, week, month or custom range: open, held (with countdown),
 * booked (opens the booking) or blocked. Open slots someone tried to book but did not finish are red
 * (click for who, to follow them up). A range lists each day under its own heading.
 */
export function BoardView({ period, onPeriodChange, theatreId, hidePicker }: { period: BoardPeriod; onPeriodChange: (p: BoardPeriod) => void; /** show only this theatre */ theatreId?: string; /** the parent already has a period picker */ hidePicker?: boolean }) {
  const board = useBoard(period)
  const now = useNow()
  const [bookedOnly, setBookedOnly] = useState(false)
  const [attemptsOf, setAttemptsOf] = useState<AttemptedSlot | null>(null)
  const days = (board.data?.days ?? []).map((d) => (theatreId ? { ...d, theatres: d.theatres.filter((t) => t.theatre.id === theatreId) } : d))
  const isRange = period.from !== period.to
  const shown = isRange && bookedOnly ? days.filter(hasBookings) : days

  return (
    <Card className={cn('overflow-hidden !rounded-[28px]', hidePicker && '!bg-transparent !shadow-none !ring-0')}>
      <div className={cn('space-y-5 p-6 pb-3', hidePicker && 'p-0 pb-3')}>
        {!hidePicker && <BoardPeriodPicker value={period} onChange={onPeriodChange} />}
        {board.data && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-1">
            <SlotCounts days={days} />
            {isRange && <Switch id="bookedOnly" checked={bookedOnly} onChange={setBookedOnly} label="Only days with bookings" />}
          </div>
        )}
      </div>

      {board.error ? (
        <ErrorState error={board.error} retry={() => board.refetch()} />
      ) : board.isLoading ? (
        <div className="space-y-3 p-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : !isRange ? (
        days[0] && <div className={cn(board.isPlaceholderData && 'opacity-60')}><TheatreRows day={days[0]} now={now} onShowAttempts={setAttemptsOf} /></div>
      ) : shown.length === 0 ? (
        <p className="p-8 text-center text-sm text-slate-500">No bookings in this period.</p>
      ) : (
        <div className={cn('divide-y divide-slate-100 dark:divide-white/[0.06]', board.isPlaceholderData && 'opacity-60')}>
          {shown.map((day) => (
            <section key={day.date} aria-label={formatDate(day.date)}>
              <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 pb-1 pt-6">
                <h3 className="font-display text-sm font-bold text-[#0f172b] dark:text-white">
                  {formatDate(day.date)}
                  {day.date === todayISO() && <span className="ml-2 rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">Today</span>}
                </h3>
                <SlotCounts days={[day]} />
              </header>
              <TheatreRows day={day} now={now} onShowAttempts={setAttemptsOf} />
            </section>
          ))}
        </div>
      )}
      <SlotAttemptsModal slot={attemptsOf} onClose={() => setAttemptsOf(null)} />
    </Card>
  )
}
