import { Users } from 'lucide-react'
import { Button } from '@/admin/components/ui/Button'
import { formatPaise } from '@/admin/lib/utils/money'
import type { MoreGuestsOffer } from '@/lib/moreGuests'

/**
 * New booking: more guests than the maximum (a theatre's, or the people a package includes) need
 * the staff member's yes first, with the price above it (src/lib/moreGuests.ts). Shown once the
 * guests counted reach the maximum.
 */
export function MoreGuestsConfirm({ offer, on, ask, onAccept, onDecline, place, unit = 'guest' }: {
  offer: MoreGuestsOffer | null
  on: boolean
  ask: boolean
  onAccept: () => void
  onDecline: () => void
  /** "Delight", "The Silver Package" */
  place: string
  unit?: 'guest' | 'person'
}) {
  if (!offer || (!ask && !on)) return null
  const units = unit === 'person' ? 'people' : 'guests'
  const price = formatPaise(offer.perGuestPaise)
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30">
      <Users className="h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        {on
          ? <>Up to <strong>{offer.upTo} {units}</strong>: {price} for each {unit} above {offer.baseMax}, added to the bill.</>
          : <>More than {offer.baseMax} {offer.baseMax === 1 ? unit : units}? {place} can take up to <strong>{offer.upTo}</strong>, at <strong>{price}</strong> for each {unit} above {offer.baseMax}.</>}
      </p>
      {on
        ? <Button variant="ghost" size="sm" onClick={onDecline}>Keep it to {offer.baseMax}</Button>
        : <Button size="sm" onClick={onAccept}>Allow more {units}</Button>}
    </div>
  )
}
