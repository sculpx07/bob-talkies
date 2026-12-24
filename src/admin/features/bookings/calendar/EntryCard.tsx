import { Users } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { formatTime } from '@/admin/lib/utils/date'
import { staffLabel } from '../constants'
import { formatCountdown } from '../utils'
import { LOOKS, styleOf } from './looks'
import type { CalendarEntry } from './types'

const who = (e: CalendarEntry) => e.customerName || e.customerMobile || 'Visitor'

/** "Form · step 3" for an unfinished form, else the booking number. */
const reference = (e: CalendarEntry) => (e.type === 'draft' ? `Form${e.step ? ` · step ${e.step}` : ''}` : e.bookingNumber ?? '')

/**
 * One booking or attempt as a filled card: time, theatre, who, then guests and reference.
 * `compact` (month grid) drops the last line. Clicking opens the side panel.
 */
export function EntryCard({ entry: e, onOpen, compact, now }: {
  entry: CalendarEntry
  onOpen: (e: CalendarEntry) => void
  compact?: boolean
  /** for the countdown on a held slot */
  now?: number
}) {
  const look = LOOKS[styleOf(e)]
  const by = e.createdBy ? `By ${staffLabel(e.createdBy)}` : ''
  const Icon = look.icon
  const time = e.startTime ? `${formatTime(e.startTime)} – ${formatTime(e.endTime)}` : 'Time not picked'
  return (
    <button
      type="button"
      onClick={() => onOpen(e)}
      title={`${time} · ${e.theatreName} · ${who(e)} · ${look.label}${by ? ` · ${by}` : ''}`}
      className={cn(
        'focus-ring group block w-full min-w-0 rounded-xl text-left transition-all hover:-translate-y-px hover:brightness-105',
        compact ? 'px-2.5 py-2' : 'px-3 py-2.5',
        look.card,
      )}
    >
      <p className={cn('font-semibold tabular-nums', compact ? 'truncate text-[11px]' : 'text-[12.5px] leading-4')}>{time}</p>
      <p className={cn('truncate opacity-90', compact ? 'text-[11px]' : 'text-[12px]')}>{e.theatreName}</p>
      <p className={cn('mt-0.5 flex min-w-0 items-center gap-1 font-medium', compact ? 'text-[11px]' : 'text-[12.5px]')}>
        <Icon className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
        <span className="truncate">{who(e)}</span>
      </p>
      {!compact && (
        <p className="mt-1 flex items-center gap-2 text-[11px] opacity-80">
          {e.guests ? <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{e.guests}</span> : null}
          <span className="truncate">{reference(e)}</span>
          {e.look === 'held' && e.holdExpiresAt && now ? <span className="ml-auto tabular-nums">{formatCountdown(e.holdExpiresAt, now)}</span> : null}
        </p>
      )}
      {!compact && by && <p className="truncate text-[11px] opacity-80">{by}</p>}
    </button>
  )
}
