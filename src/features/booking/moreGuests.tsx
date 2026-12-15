import { Users } from 'lucide-react'
import { formatINR } from '@/lib/utils/currency'
import { cn } from '@/lib/utils/cn'
import type { MoreGuestsOffer } from '@/lib/moreGuests'

/*
 * The website's question at the maximum: "More than 4 guests? Delight can take up to 6, at ₹100
 * for each guest above 4." (see src/lib/moreGuests.ts). Used by the normal flow's Details step and
 * the package flow's first step.
 */

/** The question at the maximum, and once accepted, what it costs (with a way back). */
export function MoreGuestsPrompt({ offer, on, ask, onAccept, onDecline, place, unit = 'guest', className }: {
  offer: MoreGuestsOffer | null
  on: boolean
  ask: boolean
  onAccept: () => void
  onDecline: () => void
  /** "Delight", "The Silver Package" */
  place: string
  /** 'guest' or 'person' */
  unit?: 'guest' | 'person'
  className?: string
}) {
  if (!offer || (!ask && !on)) return null
  const units = unit === 'person' ? 'people' : 'guests'
  const price = formatINR(offer.perGuestPaise)
  return (
    <div role="status" className={cn('flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm', className)}
      style={{ background: 'rgba(245,199,106,0.12)', border: '1px solid rgba(245,199,106,0.45)' }}>
      <Users size={18} className="shrink-0" style={{ color: '#F5C76A' }} aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-snug">
        {on ? (
          <>Up to <strong>{offer.upTo} {units}</strong>: {price} for each {unit} above {offer.baseMax}.</>
        ) : (
          <>More than {offer.baseMax} {offer.baseMax === 1 ? unit : units}? {place} can take up to <strong>{offer.upTo}</strong>, at <strong>{price}</strong> for each {unit} above {offer.baseMax}.</>
        )}
      </p>
      {on ? (
        <button type="button" onClick={onDecline} className="shrink-0 text-xs font-semibold underline underline-offset-2">
          Keep it to {offer.baseMax}
        </button>
      ) : (
        <button type="button" onClick={onAccept} className="shrink-0 rounded-full px-4 py-2 text-xs font-bold"
          style={{ background: 'linear-gradient(135deg,#f5d7a1,#c9933a)', color: '#3d0a24' }}>
          Yes, add more {units}
        </button>
      )}
    </div>
  )
}
