import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { addonKeys, theatreKeys } from '@/lib/api/queryKeys'
import type { Addon } from '@/schemas/addon'
import type { Theatre } from '@/schemas/theatre'
import type { BookingState } from '@/features/booking/state/booking.reducer'
import { trackEvent } from './events'

/** Booking steps (pages/book/BookPage.tsx): 3 theatre + slot, 4 details, 6 cake, 7 add-ons, 8 review + pay. */
const FIRST_STEP = 3
const CAKE_STEP = 6
const ADDONS_STEP = 7
const CHECKOUT_STEP = 8

/**
 * Sends the booking-journey events by watching the booking state, so every way of changing a
 * selection (the home page finder, a saved plan, a shared link, the steps themselves) is tracked
 * the same way. State restored after a page reload is not a change, so nothing is sent twice.
 */
export function useBookingTracking(state: BookingState): void {
  const queryClient = useQueryClient()
  const previous = useRef(state)

  useEffect(() => {
    const prev = previous.current
    previous.current = state
    // not in a booking (or it was just reset). A package booking can have its date and time chosen before the occasion.
    if (prev === state || (!state.occasion && !state.packageId)) return

    const theatreName = () =>
      queryClient.getQueryData<Theatre[]>(theatreKeys.list())?.find((t) => t.id === state.theatreId)?.name ?? state.theatreSlug ?? undefined
    const context = { occasion: state.occasion, theatre: state.theatreId ? theatreName() : undefined }

    if (state.step >= FIRST_STEP && prev.step < FIRST_STEP) {
      trackEvent('start_booking', { guests: state.guests + state.kids, date: state.date }, context)
    }
    if (state.occasion && state.occasion !== prev.occasion) trackEvent('select_occasion', { occasion: state.occasion }, context)
    if (state.guests !== prev.guests || state.kids !== prev.kids) {
      trackEvent('select_guest_count', { guests: state.guests + state.kids, kids: state.kids }, context)
    }
    if (state.theatreId && state.theatreId !== prev.theatreId) trackEvent('select_theatre', { theatreId: state.theatreId }, context)
    if (state.slotId && (state.slotId !== prev.slotId || state.date !== prev.date)) {
      trackEvent('select_date_time', { date: state.date, slotId: state.slotId }, context)
    }

    const added = state.addonIds.filter((id) => !prev.addonIds.includes(id))
    if (added.length) {
      const catalogue = queryClient.getQueryData<Addon[]>(addonKeys.list(state.theatreId ?? undefined)) ?? []
      for (const id of added) {
        const item = catalogue.find((a) => a.id === id)
        trackEvent(
          'add_addon',
          {
            itemId: id,
            item: item?.cakeName ? `${item.cakeName} ${item.sizeLabel ?? ''}`.trim() : item?.name,
            category: item?.category,
            quantity: 1,
            // it was one of the suggestions for this occasion
            recommended: Boolean(state.occasion && item?.recommendedFor?.includes(state.occasion)),
          },
          { ...context, valuePaise: item?.pricePaise },
        )
      }
    }

    if (state.couponCode && state.couponCode !== prev.couponCode) trackEvent('apply_coupon', { code: state.couponCode }, context)

    if (state.step !== prev.step) {
      if (state.step === CAKE_STEP) trackEvent('view_addons', { category: 'cake' }, context)
      if (state.step === ADDONS_STEP) trackEvent('view_addons', { category: 'addons' }, context)
      if (state.step === CHECKOUT_STEP) {
        trackEvent('begin_checkout', { addons: state.addonIds.length, coupon: state.couponCode }, { ...context, valuePaise: state.serverQuote?.totalPaise })
      }
    }
  }, [state, queryClient])
}

const checked = new Set<string>()

/**
 * check_availability, once per date in a page load. The booking page loads the slots of every
 * theatre for the chosen date at once, and they are re-fetched often: that is one check, not many.
 */
export function trackAvailabilityCheck(theatreId: string, date: string, slots: Array<{ status: string }>): void {
  if (checked.has(date)) return
  checked.add(date)
  trackEvent('check_availability', { theatreId, date, slots: slots.length, available: slots.filter((s) => s.status === 'available' || s.status === 'high_demand').length })
}
