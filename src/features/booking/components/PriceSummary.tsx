import { useBooking } from '../state/booking.context'
import { countedFromCounters } from '@/lib/guestCount'
import { useTheatres } from '@/features/catalog/api'
import { OverflowNote } from './OverflowNote'
import { motion } from 'framer-motion'
import { useCurrentQuote } from '../hooks/useCurrentQuote'
import { formatINR } from '@/lib/utils/currency'
import { advancePercentText } from '@/features/booking/advance'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils/cn'

interface PriceSummaryProps {
  compact?: boolean
}

export function PriceSummary({ compact }: PriceSummaryProps) {
  const { data: quote, isLoading } = useCurrentQuote()
  const { state } = useBooking()
  const { data: theatres = [] } = useTheatres()
  const theatre = theatres.find((t) => t.id === state.theatreId)
  // the theatre's advance: "30%", or nothing for a fixed amount (its value is shown below)
  const advanceShare = advancePercentText(quote ? { type: quote.advanceType ?? 'percent', percent: quote.advancePercent } : null)

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-6 w-full" />)}
      </div>
    )
  }

  if (!quote) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={cn(!compact && 'bk-glass-card overflow-hidden rounded-3xl')}
    >
      {!compact && (
        <div className="relative overflow-hidden bg-[linear-gradient(135deg,#5c1535,#8b1a3a_55%,#d9126a)] px-6 py-5">
          <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15 blur-xl" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-12 left-1/3 h-28 w-28 rounded-full bg-[#f5bd61]/30 blur-xl" aria-hidden="true" />
          <p className="relative text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">Your booking</p>
          <p className="relative mt-0.5 font-display text-2xl font-bold text-white">Price Summary</p>
        </div>
      )}
      <div className={cn(!compact && 'p-6')}>
        <dl className="space-y-3">
          {quote.lineItems.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.07, duration: 0.5 }}
              className={cn('flex justify-between gap-4 text-sm', item.paise < 0 ? 'text-emerald-600' : 'text-[#5b2535]')}
            >
              <dt>{item.label}</dt>
              <dd className="font-semibold">{item.paise < 0 ? '-' : ''}{formatINR(Math.abs(item.paise))}</dd>
            </motion.div>
          ))}
        </dl>
        <OverflowNote theatre={theatre} guests={countedFromCounters(state.guests, state.kids)} className="mt-3" />
        {quote.couponNote && <p role="status" className="mt-3 rounded-xl bg-[#fff1d6] px-3 py-2 text-xs text-[#7a4a00]">Coupon not applied: {quote.couponNote}</p>}
        <div className="my-5 border-t border-dashed border-[#d9b8e0]" />
        <div className="flex items-end justify-between">
          <span className="text-sm font-bold uppercase tracking-wider text-[#7d4555]">Total</span>
          <span className="bg-[linear-gradient(135deg,#5c1535,#c0125a)] bg-clip-text text-4xl font-bold tabular-nums text-transparent">{formatINR(quote.totalPaise)}</span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#fce8f0] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8b1a3a]">Pay now{advanceShare && ` (${advanceShare})`}</p>
            <p className="mt-1 text-xl font-bold text-[#5c1535]">{formatINR(quote.advancePaise)}</p>
          </div>
          <div className="rounded-2xl bg-[#fff1d6] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8f6420]">Balance at venue</p>
            <p className="mt-1 text-xl font-bold text-[#4a2a00]">{formatINR(quote.balancePaise)}</p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
