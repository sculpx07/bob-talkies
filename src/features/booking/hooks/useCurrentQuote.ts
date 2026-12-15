import { useEffect } from 'react'
import { useBooking } from '../state/booking.context'
import { useTheatres } from '@/features/catalog/api'
import { hasOverflow, OVERFLOW_MAX_GUESTS, OVERFLOW_PER_GUEST_PAISE, OVERFLOW_SEATING } from '../overflow'
import { usePriceQuote } from './usePriceQuote'

/** Price quote for whatever is currently selected; mirrors it into booking state for the sticky bar and payment. */
export function useCurrentQuote() {
  const { state, dispatch } = useBooking()
  const { data: theatres = [] } = useTheatres()
  const theatre = theatres.find((t) => t.id === state.theatreId)
  const guests = Math.min(state.guests + state.kids, OVERFLOW_MAX_GUESTS)
  const query = usePriceQuote({
    theatreId: state.theatreId ?? undefined,
    date: state.date ?? undefined,
    slotId: state.slotId ?? undefined,
    guests,
    decoration: state.decoration,
    addonIds: state.addonIds,
    couponCode: state.couponCode ?? undefined,
    occasion: state.occasion ?? undefined,
    ...(state.usePoints && { usePoints: true }),
    // only the package booking flow sets one
    ...(state.packageId && { packageId: state.packageId }),
  }, theatre && hasOverflow(theatre) ? { seating: OVERFLOW_SEATING, extraPaise: OVERFLOW_PER_GUEST_PAISE } : undefined)
  const quote = query.data
  useEffect(() => {
    if (quote && JSON.stringify(state.serverQuote) !== JSON.stringify(quote)) {
      dispatch({ type: 'SET_SERVER_QUOTE', quote })
    }
  }, [quote, state.serverQuote, dispatch])
  return query
}
