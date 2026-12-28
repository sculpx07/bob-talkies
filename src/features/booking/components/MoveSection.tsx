import { CalendarDays, CalendarClock } from 'lucide-react'
import { PartyDatePicker } from '@/components/ui/PartyDatePicker'
import { Skeleton } from '@/components/ui/Skeleton'
import { groupByOption } from '@/features/booking/slotOptions'
import type { Slot } from '@/features/booking/hooks/useAvailability'
import type { Theatre } from '@/schemas/theatre'
import { formatINR } from '@/lib/utils/currency'
import { formatDate, formatTime, getTodayIST } from '@/lib/utils/date'
import { cn } from '@/lib/utils/cn'

/** Where and when a booking is. */
export interface Place {
  theatreId: string
  date: string
  /** null until a time is picked for a new theatre or date */
  slotId: string | null
}

/**
 * Change booking: pick another theatre, date or time. The booking's own time is one of the free ones.
 * `theatreClosedNote`: why the theatre can no longer be changed ('' = it can).
 */
export function MoveSection({ place, theatreClosedNote, theatres: all, slots, loading, failed, onMove, onPickSlot }: {
  place: Place
  theatreClosedNote: string
  theatres: Theatre[]
  slots: Slot[]
  loading: boolean
  failed: boolean
  onMove: (to: { theatreId?: string; date?: string }) => void
  onPickSlot: (slotId: string) => void
}) {
  const theatres = theatreClosedNote ? all.filter((t) => t.id === place.theatreId) : all
  return (
    <section className="rounded-3xl bg-[#fff8f9] p-5 sm:p-6">
      <p className="flex items-center gap-2 font-bold text-[#3d0a24]"><CalendarClock size={16} /> Theatre, date & time</p>
      <p className="mt-0.5 text-xs text-[#7d4555]">The price follows the theatre and time you pick. Your advance stays the same.</p>

      <div role="radiogroup" aria-label="Theatre" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {theatres.map((t) => {
          const active = t.id === place.theatreId
          return (
            <button
              key={t.id} type="button" role="radio" aria-checked={active} onClick={() => !active && onMove({ theatreId: t.id })}
              className={cn('rounded-2xl border px-3 py-2.5 text-left transition-colors', active ? 'border-[#8b1a3a] bg-[#8b1a3a] text-white' : 'border-[#f0c9d6] bg-white text-[#3d0a24] hover:border-[#8b1a3a]')}
            >
              <span className="block truncate text-sm font-bold">{t.name}</span>
              <span className={cn('block text-xs', active ? 'text-white/85' : 'text-[#7d4555]')}>Up to {t.capacityMax} guests · from {formatINR(t.startingPricePaise)}</span>
            </button>
          )
        })}
      </div>
      {theatreClosedNote && <p className="mt-2 rounded-xl bg-[#fdf3dc] px-3 py-2 text-xs text-[#7a5410]">{theatreClosedNote} You can still change everything else.</p>}

      <div className="mt-4 max-w-xs">
        <label htmlFor="move-date" className="mb-1.5 block text-xs font-bold text-[#3d0a24]">Date</label>
        <PartyDatePicker id="move-date" value={place.date} min={formatDate(getTodayIST(), 'yyyy-MM-dd')} onChange={(date) => date && onMove({ date })} icon={<CalendarDays size={18} />} />
      </div>

      <p className="mb-1.5 mt-4 text-xs font-bold text-[#3d0a24]">Time</p>
      {loading ? <Skeleton className="h-14 w-full" />
        : failed ? <p className="text-sm text-[#c2255c]">Could not load the times. Please try again.</p>
          : !slots.length ? <p className="text-sm text-[#7d4555]">No times on this day. Please pick another date.</p>
            : (
              <div role="radiogroup" aria-label="Time" className="space-y-3">
                {groupByOption(slots).map(({ option, slots: list }) => (
                  <div key={option}>
                    {option && <p className="mb-1.5 text-xs font-semibold text-[#8b1a3a]">{option}</p>}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {list.map((s) => <SlotButton key={s.id} slot={s} active={s.id === place.slotId} onPick={() => onPickSlot(s.id)} />)}
                    </div>
                  </div>
                ))}
              </div>
            )}
    </section>
  )
}

function SlotButton({ slot, active, onPick }: { slot: Slot; active: boolean; onPick: () => void }) {
  const taken = slot.status === 'booked' || slot.status === 'held'
  return (
    <button
      type="button" role="radio" aria-checked={active} disabled={taken} onClick={onPick}
      className={cn(
        'rounded-2xl border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45',
        active ? 'border-[#8b1a3a] bg-[#8b1a3a] text-white' : 'border-[#f0c9d6] bg-white text-[#3d0a24] enabled:hover:border-[#8b1a3a]',
      )}
    >
      <span className="block text-xs font-bold sm:text-sm">{formatTime(slot.start)} – {formatTime(slot.end)}</span>
      <span className={cn('block text-xs', active ? 'text-white/85' : 'text-[#7d4555]')}>{taken ? 'Booked' : formatINR(slot.pricePaise)}{!taken && slot.note ? ` · ${slot.note}` : ''}</span>
    </button>
  )
}
