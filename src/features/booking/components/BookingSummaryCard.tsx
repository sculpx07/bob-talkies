import { useBooking } from '../state/booking.context'
import { countedFromCounters } from '@/lib/guestCount'
import { useTheatres } from '@/features/catalog/api'
import { OverflowNote } from './OverflowNote'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useCurrentQuote } from '../hooks/useCurrentQuote'
import { formatINR } from '@/lib/utils/currency'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils/cn'

/** Running total and breakdown, all taken from the server price quote. */
export function BookingSummaryCard({ className }: { className?: string }) {
  const { data: quote, isLoading } = useCurrentQuote()
  const { state } = useBooking()
  const { data: theatres = [] } = useTheatres()
  const theatre = theatres.find((t) => t.id === state.theatreId)
  const [open, setOpen] = useState(true)

  return (
    <div className={cn('overflow-hidden rounded-3xl bg-white ring-1 ring-[#f5d5e0]', className)}>
      <div className="flex items-center justify-between bg-[#f6e6ef] px-5 py-3.5">
        <span className="font-display text-lg font-bold text-[#3d0a24]">Total</span>
        <span className="text-xl font-bold tabular-nums text-[#5c1535]">{quote ? formatINR(quote.totalPaise) : '—'}</span>
      </div>
      <div className="px-5 py-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mb-3 flex w-full items-center justify-between text-left text-sm font-bold text-[#8b1a3a]"
        >
          Booking summary
          <ChevronDown size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>

        {isLoading || !quote ? (
          <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-5 w-full" />)}</div>
        ) : (
          <>
            {open && (
              <dl className="space-y-2 text-sm">
                {quote.lineItems.map((item, i) => (
                  <div key={i} className={cn('flex justify-between gap-3', item.paise < 0 ? 'text-emerald-600' : 'text-[#5b2535]')}>
                    <dt>{item.label}</dt>
                    <dd className="font-semibold tabular-nums">{item.paise < 0 ? '-' : ''}{formatINR(Math.abs(item.paise))}</dd>
                  </div>
                ))}
              </dl>
            )}
            <OverflowNote theatre={theatre} guests={countedFromCounters(state.guests, state.kids)} className="mt-3" />
            {quote.couponNote && <p role="status" className="mt-2 rounded-xl bg-[#fff1d6] px-3 py-2 text-xs text-[#7a4a00]">Coupon not applied: {quote.couponNote}</p>}
            <div className="my-3 border-t border-[#f5d5e0]" />
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between font-bold text-[#3d0a24]">
                <dt>Advance payable</dt>
                <dd className="tabular-nums">{formatINR(quote.advancePaise)}</dd>
              </div>
              <div className="flex justify-between text-[#5b2535]">
                <dt>Balance amount</dt>
                <dd className="tabular-nums">{formatINR(quote.balancePaise)}</dd>
              </div>
            </dl>
            <p className="mt-1 text-right text-[11px] text-[#7d4555]">Payable at the venue</p>
          </>
        )}
      </div>
    </div>
  )
}
