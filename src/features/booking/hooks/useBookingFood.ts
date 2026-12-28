import { useEffect } from 'react'
import { useFoodMenu } from '@/features/catalog/api'
import { useToast } from '@/components/ui/Toast'
import { useBooking } from '../state/booking.context'
import { orderable } from '../food'

/**
 * The food menu for the booking being built. Food picked earlier (a saved plan, a reminder link)
 * that can no longer be ordered is taken off the booking, and the visitor is told.
 * `hasFood` is false once it is known that nothing is on the menu: the Food step is then left out.
 */
export function useBookingFood() {
  const { state, dispatch } = useBooking()
  const { toast } = useToast()
  const { data: menu } = useFoodMenu()

  useEffect(() => {
    if (!menu) return
    const left = orderable(state.food, menu)
    if (left.length === state.food.length) return
    dispatch({ type: 'SET_FOOD', food: left })
    toast('info', 'Some food is not available now', 'It was taken off your booking. Please check the Food step.')
  }, [menu, state.food]) // eslint-disable-line react-hooks/exhaustive-deps

  return { menu, hasFood: !menu || menu.length > 0 }
}
