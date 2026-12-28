import { useEffect } from 'react'
import { useBooking } from '../state/booking.context'
import { usePriceQuote } from './usePriceQuote'

/** Price quote for whatever is currently selected; mirrors it into booking state for the sticky bar and payment. */
export function useCurrentQuote() {
  const { state, dispatch } = useBooking()
  // the server checks the limit (seats, or the theatre's overflow) and prices guests above the seats
  const guests = state.guests + state.kids
  const query = usePriceQuote({
    theatreId: state.theatreId ?? undefined,
    date: state.date ?? undefined,
    slotId: state.slotId ?? undefined,
    guests,
    decoration: state.decoration,
    addonIds: state.addonIds,
    food: state.food,
    couponCode: state.couponCode ?? undefined,
    occasion: state.occasion ?? undefined,
    ...(state.usePoints && { usePoints: true }),
    // kids under 5 (every 5 count as one guest); only the package booking flow sets a package
    kids: state.kids,
    ...(state.packageId && { packageId: state.packageId }),
  })
  const quote = query.data
  useEffect(() => {
    if (quote && JSON.stringify(state.serverQuote) !== JSON.stringify(quote)) {
      dispatch({ type: 'SET_SERVER_QUOTE', quote })
    }
  }, [quote, state.serverQuote, dispatch])
  return query
}
