import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui/Toast'
import { clearDraft } from '@/features/booking/draft'
import { useBooking } from '@/features/booking/state/booking.context'
import { clearAllBookingStates } from '@/features/booking/state/booking.storage'
import { availabilityKeys, bookingKeys } from '@/lib/api/queryKeys'
import { customerSession } from './session'

/** What was loaded for the signed-in customer. */
const PRIVATE_QUERIES = [['my-bookings'], bookingKeys.all, ['booking-edit-preview'], ['rewards', 'me'], availabilityKeys.all]

/**
 * Logs the customer out on this device: the login, their loaded bookings and points, and the
 * details of a booking being filled in are all removed. They land on the My Bookings sign-in.
 */
export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { dispatch } = useBooking()
  const { toast } = useToast()

  return useCallback(() => {
    customerSession.clear()
    dispatch({ type: 'RESET' })
    clearAllBookingStates()
    clearDraft()
    PRIVATE_QUERIES.forEach((queryKey) => queryClient.removeQueries({ queryKey }))
    navigate('/my-booking')
    toast('success', 'Logged out')
  }, [navigate, queryClient, dispatch, toast])
}
