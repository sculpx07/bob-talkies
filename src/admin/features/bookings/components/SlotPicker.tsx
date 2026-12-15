import { useEffect, useReducer } from 'react'
import { useDaySchedule } from '@/admin/features/slots/api'
import { formatTime, slotTiming } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'

const STATUS_TEXT = { open: 'Open', held: 'Held', booked: 'Booked', blocked: 'Blocked' } as const

/** Pick an open slot of a theatre on a date (new booking, reschedule). Slots already under way or over cannot be picked. */
export function SlotPicker({ theatreId, date, value, onChange, currentSlotId, invalid }: {
  theatreId: string
  date: string
  value: string
  onChange: (slotId: string) => void
  /** the booking's present slot (marked, not selectable) */
  currentSlotId?: string
  invalid?: boolean
}) {
  const day = useDaySchedule(theatreId, date)
  // re-check every minute, so a slot that begins while the page is open stops being offered
  const [, tick] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [])

  if (!theatreId || !date) return <p className="text-sm italic text-slate-500 dark:text-slate-400">Pick a theatre and date first.</p>
  if (day.isLoading) return <p className="text-sm italic text-slate-500 dark:text-slate-400">Loading slots…</p>
  if (!day.data?.slots.length) return <p className="text-sm italic text-slate-500 dark:text-slate-400">No slots run on this day.</p>

  return (
    <div role="radiogroup" aria-label="Slot" className={cn('flex flex-wrap gap-2.5', invalid && 'rounded-2xl ring-2 ring-red-200 ring-offset-2')}>
      {day.data.dayBlocked && <p className="w-full text-sm text-slate-600">Whole day blocked: {day.data.dayBlocked.reason}</p>}
      {day.data.slots.map((s) => {
        const current = s.id === currentSlotId
        // the server refuses a slot that has begun; say so here instead of "Open"
        const timing = slotTiming(date, s.startTime, s.endTime)
        const gone = timing !== 'upcoming'
        const free = s.status === 'open' && !current && !gone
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
              'focus-ring flex min-w-[9.5rem] flex-col rounded-full px-5 py-2.5 text-left text-sm ring-1 transition-all',
              selected
                ? 'bg-violet-600 text-white ring-violet-600 shadow-[0_10px_22px_-10px_rgba(109,40,217,0.7)] dark:shadow-none'
                : 'bg-white text-slate-900 ring-slate-300 hover:bg-violet-50/60 hover:ring-violet-400 dark:bg-[#181e34] dark:text-white dark:ring-white/10 dark:hover:ring-violet-400/50',
              !free && 'cursor-not-allowed opacity-50 hover:ring-zinc-200',
            )}
          >
            <span className="font-semibold tabular-nums">{formatTime(s.startTime)} – {formatTime(s.endTime)}</span>
            {s.option && <span className={cn('text-xs font-medium', selected ? 'text-violet-100' : 'text-violet-700 dark:text-violet-300')}>{s.option}{s.note ? ` · ${s.note}` : ''}</span>}
            <span className={cn('mt-0.5 text-xs', selected ? 'text-white/80' : 'text-slate-500 dark:text-slate-400')}>
              {current ? 'Current slot'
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
