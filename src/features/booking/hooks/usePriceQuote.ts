import { useQuery } from '@tanstack/react-query'
import { bookingApi, type QuoteRequest } from '../api'

/**
 * The server's price for a selection. It checks every rule and prices everything itself,
 * including guests above a theatre's seats (Admin → Theatres → More guests than capacity).
 */
export function usePriceQuote(request: Partial<QuoteRequest>) {
  const isReady = Boolean(request.theatreId && request.date && request.slotId)
  return useQuery({
    queryKey: ['booking', 'quote', request],
    queryFn: () => bookingApi.getQuote(request as QuoteRequest),
    enabled: isReady,
    staleTime: 30_000,
  })
}
