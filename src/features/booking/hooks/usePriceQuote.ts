import { useQuery } from '@tanstack/react-query'
import { bookingApi, type QuoteRequest } from '../api'
import type { ServerQuote } from '../state/booking.reducer'

/**
 * `overflow`: for a theatre that takes more guests than its seating. If the server does not accept that
 * many guests, ask for the quote at the seating size and add the per-guest extra here, so the summary
 * still shows. (A server that already prices overflow answers the first call and is used as is.)
 */
export interface OverflowFallback { seating: number; extraPaise: number }

function withOverflow(quote: ServerQuote, extraPaise: number): ServerQuote {
  if (extraPaise <= 0) return quote
  const totalPaise = quote.totalPaise + extraPaise
  const advancePaise = quote.advanceType === 'percent' && quote.advancePercent != null
    ? Math.round((totalPaise * quote.advancePercent) / 100)
    : quote.advancePaise
  return {
    ...quote,
    lineItems: [...quote.lineItems, { label: 'Extra guests', paise: extraPaise }],
    totalPaise,
    advancePaise,
    balancePaise: Math.max(0, totalPaise - advancePaise),
  }
}

export function usePriceQuote(request: Partial<QuoteRequest>, overflow?: OverflowFallback) {
  const isReady = Boolean(
    request.theatreId && request.date && request.slotId,
  )
  return useQuery({
    queryKey: ['booking', 'quote', request, overflow ?? null],
    queryFn: async () => {
      const body = request as QuoteRequest
      try {
        return await bookingApi.getQuote(body)
      } catch (err) {
        if (!overflow || (body.guests ?? 0) <= overflow.seating) throw err
        const base = await bookingApi.getQuote({ ...body, guests: overflow.seating })
        return withOverflow(base, (body.guests - overflow.seating) * overflow.extraPaise)
      }
    },
    enabled: isReady,
    staleTime: 30_000,
  })
}
