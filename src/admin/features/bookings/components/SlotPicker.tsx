import { useEffect, useReducer } from 'react'
import { useDaySchedule } from '@/admin/features/slots/api'
import { formatTime, slotTiming } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'

const STATUS_TEXT = { open: 'Open', held: 'Held', booked: 'Booked', blocked: 'Blocked' } as const

/** Pick an open slot of a theatre on a date (new booking, reschedule). Slots already under way or over cannot be picked. */
export function SlotPicker({ theatreId, date, value, onChange, currentSlotId, ownBookingId, invalid }: {
  theatreId: string
  date: string
  value: string
  onChange: (slotId: string) => void
  /** the booking's present slot (marked, not selectable) */
  currentSlotId?: string
  /** the booking being changed: the time it holds itself counts as free */
  ownBookingId?: string
  invalid?: boolean
}) {
  const day = useDaySchedule(theatreId, date)
  // re-check every minute, so a slot that begins while the page is open stops being offered
  const [, tick] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [])

  if (!theatreId || !date) return <p className="text-sm text-slate-500">Pick a theatre and date first.</p>
  if (day.isLoading) return <p className="text-sm text-slate-500">Loading slots…</p>
  if (!day.data?.slots.length) return <p className="text-sm text-slate-500">No slots run on this day.</p>

  return (
    <div role="radiogroup" aria-label="Slot" className={cn('grid grid-cols-2 gap-2 sm:grid-cols-3', invalid && 'rounded-lg ring-2 ring-red-200 ring-offset-2')}>
      {day.data.dayBlocked && <p className="col-span-full text-sm text-slate-600">Whole day blocked: {day.data.dayBlocked.reason}</p>}
      {day.data.slots.map((s) => {
        const current = s.id === currentSlotId
        // the server refuses a slot that has begun; say so here instead of "Open"
        const timing = slotTiming(date, s.startTime, s.endTime)
        const gone = timing !== 'upcoming'
        const own = Boolean(ownBookingId) && s.booking?.id === ownBookingId
        const free = (s.status === 'open' || own) && !current && !gone
        const selected = value === s.id
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={!free}
            onClick={() => onChange(s.id)}
            className={cn(
              'focus-ring flex flex-col rounded-lg border px-3 py-2 text-left text-sm transition-colors',
              selected ? 'border-violet-600 bg-violet-50' : 'border-slate-300 hover:border-violet-400',
              !free && 'cursor-not-allowed opacity-50 hover:border-slate-300',
            )}
          >
            <span className="font-medium">{formatTime(s.startTime)} – {formatTime(s.endTime)}</span>
            {s.option && <span className="text-xs font-medium text-violet-700">{s.option}{s.note ? ` · ${s.note}` : ''}</span>}
            <span className="text-xs text-slate-500">
              {current ? 'Current slot'
                : own ? `This booking · ${formatPaise(s.pricePaise)}`
                : s.booking ? `${STATUS_TEXT[s.status]} · ${s.booking.customerName}`
                  : gone ? (timing === 'started' ? 'Started' : 'Finished')
                    : free ? `Open · ${formatPaise(s.pricePaise)}` : STATUS_TEXT[s.status]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
