import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { addonKeys, foodKeys, theatreKeys } from '@/lib/api/queryKeys'
import type { Addon } from '@/schemas/addon'
import type { FoodCategory } from '@/schemas/food'
import type { Theatre } from '@/schemas/theatre'
import type { BookingState } from '@/features/booking/state/booking.reducer'
import { foodByOption } from '@/features/booking/food'
import { BOOKING_STEP } from '@/features/booking/steps'
import { trackEvent } from './events'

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

    if (state.step >= BOOKING_STEP.THEATRE && prev.step < BOOKING_STEP.THEATRE) {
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

    const newFood = state.food.filter((l) => !prev.food.some((p) => p.option === l.option))
    if (newFood.length) {
      const menu = foodByOption(queryClient.getQueryData<FoodCategory[]>(foodKeys.menu()) ?? [])
      for (const { option, quantity } of newFood) {
        const choice = menu.get(option)
        trackEvent('add_addon', { itemId: option, item: choice?.name, category: 'food', quantity, recommended: false }, { ...context, valuePaise: choice && choice.option.pricePaise * quantity })
      }
    }

    if (state.couponCode && state.couponCode !== prev.couponCode) trackEvent('apply_coupon', { code: state.couponCode }, context)

    if (state.step !== prev.step) {
      if (state.step === BOOKING_STEP.CAKE) trackEvent('view_addons', { category: 'cake' }, context)
      if (state.step === BOOKING_STEP.ADDONS) trackEvent('view_addons', { category: 'addons' }, context)
      if (state.step === BOOKING_STEP.FOOD) trackEvent('view_addons', { category: 'food' }, context)
      if (state.step === BOOKING_STEP.PAY) {
        trackEvent('begin_checkout', { addons: state.addonIds.length, food: state.food.length, coupon: state.couponCode }, { ...context, valuePaise: state.serverQuote?.totalPaise })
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
