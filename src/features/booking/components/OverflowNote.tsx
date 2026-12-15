import { Users } from 'lucide-react'
import { formatINR } from '@/lib/utils/currency'
import { overflowBreakdown, overflowChargePaise } from '../overflow'
import { cn } from '@/lib/utils/cn'

/** The extra charge for guests above the seating, shown on the theatre card, summary and checkout. */
export function OverflowNote({ theatre, guests, className }: { theatre?: { capacityMax: number; overflow?: { maxGuests: number; perGuestPaise: number } | null }; guests: number; className?: string }) {
  if (!theatre) return null
  const breakdown = overflowBreakdown(theatre, guests)
  if (!breakdown) return null
  return (
    <p role="status" className={cn('flex items-start gap-2 rounded-xl bg-[#fff1d6] px-3 py-2 text-xs font-medium text-[#7a4a00]', className)}>
      <Users size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>
        Extra charge for guests above the {theatre.capacityMax} seats: <strong>{formatINR(overflowChargePaise(theatre, guests))}</strong>
        <span className="block font-normal opacity-80">{breakdown}</span>
      </span>
    </p>
  )
}
