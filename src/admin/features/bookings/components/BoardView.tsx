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

const slotStyle: Record<SlotStatus, string> = {
  open: 'border-emerald-200 bg-emerald-50/60 text-emerald-900',
  held: 'border-amber-300 bg-amber-50 text-amber-900',
  booked: 'border-violet-300 bg-violet-50 text-violet-900 hover:border-violet-500',
  blocked: 'border-slate-200 bg-slate-100 text-slate-500',
}
/** an open slot someone tried to book but did not finish */
const TRIED_STYLE = 'border-red-300 bg-red-50 text-red-900 hover:border-red-500'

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

function SlotCounts({ days }: { days: DayBoard[] }) {
  const c = countSlots(days)
  return (
    <p className="text-sm text-slate-500">
      <span className="font-medium text-violet-700">{c.booked} booked</span> · <span className="text-amber-700">{c.held} held</span> · <span className="text-emerald-700">{c.open} open</span>
      {c.blocked > 0 && <> · {c.blocked} blocked</>}
      {c.tried > 0 && <> · <span className="font-medium text-red-700">{c.tried} tried, not booked</span></>}
    </p>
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
  const body = (
    <>
      <p className="flex items-center justify-between gap-1 text-xs font-semibold">
        <span>{formatTime(slot.startTime)}{slot.option && <span className="font-normal opacity-80"> · {slot.option}</span>}</span>
        {/* on a slot that is no longer open, a tag shows that others had tried for it */}
        {tried > 0 && slot.status !== 'open' && (
          <span className="shrink-0 rounded-full bg-red-100 px-1.5 text-[10px] font-semibold text-red-700" title={`Tried, not booked: ${triedNames(slot)}`}>{tried} tried</span>
        )}
      </p>
      {slot.booking ? (
        <>
          <p className="mt-0.5 truncate text-sm font-medium">{slot.booking.customerName}</p>
          <p className="text-xs opacity-80">
            {slot.booking.guests} guests
            {slot.status === 'held' && slot.booking.holdExpiresAt && ` · hold ${formatCountdown(slot.booking.holdExpiresAt, now)}`}
          </p>
        </>
      ) : slot.status === 'blocked' ? (
        <p className="mt-0.5 flex items-center gap-1 truncate text-xs"><Lock className="h-3 w-3 shrink-0" />{slot.blockReason}</p>
      ) : (
        <>
          <p className="mt-0.5 text-xs">Open · {formatPaise(slot.pricePaise)}</p>
          {tried > 0 && <p className="mt-0.5 truncate text-xs font-medium">{tried} tried · {triedNames(slot)}</p>}
        </>
      )}
    </>
  )
  const openAndTried = slot.status === 'open' && tried > 0
  const className = cn('block w-40 shrink-0 rounded-lg border px-3 py-2 text-left transition-colors', openAndTried ? TRIED_STYLE : slotStyle[slot.status])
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
      <Link to={`/bookings/new?theatre=${theatre.id}&date=${date}&slot=${slot.id}`} className={cn('focus-ring hover:border-emerald-500', className)} title="Book this slot">
        {body}
      </Link>
    )
  }
  return <div className={className}>{body}</div>
}

/** One day: a row per theatre with its slots. */
function TheatreRows({ day, now, onShowAttempts }: { day: DayBoard; now: number; onShowAttempts: ShowAttempts }) {
  return (
    <ul className="divide-y divide-slate-100">
      {day.theatres.map((t) => (
        <li key={t.theatre.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-start">
          <div className="w-40 shrink-0">
            <p className="font-medium text-slate-900">{t.theatre.name}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {!t.theatre.isActive && <span className="text-xs text-red-600">Inactive</span>}
              {t.dayBlocked && <span className="text-xs text-slate-500">Closed: {t.dayBlocked.reason}</span>}
              {t.specialDate && <StatusBadge status={t.specialDate.type} map={SPECIAL_DATE_BADGE} />}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {t.slots.length
              ? t.slots.map((s) => <SlotCell key={s.id} slot={s} now={now} theatre={t.theatre} date={day.date} onShowAttempts={onShowAttempts} />)
              : <p className="text-sm text-slate-400">No slots run this day</p>}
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
export function BoardView({ period, onPeriodChange }: { period: BoardPeriod; onPeriodChange: (p: BoardPeriod) => void }) {
  const board = useBoard(period)
  const now = useNow()
  const [bookedOnly, setBookedOnly] = useState(false)
  const [attemptsOf, setAttemptsOf] = useState<AttemptedSlot | null>(null)
  const days = board.data?.days ?? []
  const isRange = period.from !== period.to
  const shown = isRange && bookedOnly ? days.filter(hasBookings) : days

  return (
    <Card className="overflow-hidden">
      <div className="space-y-3 border-b border-slate-100 p-4">
        <BoardPeriodPicker value={period} onChange={onPeriodChange} />
        {board.data && (
          <div className="flex flex-wrap items-center justify-between gap-3">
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
        <div className={cn('divide-y divide-slate-200', board.isPlaceholderData && 'opacity-60')}>
          {shown.map((day) => (
            <section key={day.date} aria-label={formatDate(day.date)}>
              <header className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {formatDate(day.date)}
                  {day.date === todayISO() && <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">Today</span>}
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
