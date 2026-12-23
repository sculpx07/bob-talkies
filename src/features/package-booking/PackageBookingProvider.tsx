import { useEffect, useRef, type ReactNode } from 'react'
import { BookingProvider, useBooking } from '@/features/booking/state/booking.context'
import { initialBookingState, type BookingState } from '@/features/booking/state/booking.reducer'
import { PACKAGE_BOOKING_STORAGE_KEY } from '@/features/booking/state/booking.storage'
import { trackEvent } from '@/features/tracking/events'
import { PACKAGE_STEP } from './steps'

/**
 * The package booking's own booking state, apart from /book's: the shared steps (details,
 * payment) read whichever provider is nearest, so they work here on this state.
 * Another package (or a fresh visit) starts a new booking; the same one carries on.
 */
export function PackageBookingProvider({ packageId, theatreId, children }: { packageId: string; theatreId?: string | null; children: ReactNode }) {
  /** true until the start of a new booking has been tracked */
  const isNew = useRef(false)
  const start = (saved: BookingState): BookingState => {
    const fresh = saved.packageId !== packageId
    if (fresh) isNew.current = true
    const base = fresh ? { ...initialBookingState } : saved
    return {
      ...base,
      packageId,
      // a package page's "Book" can name the theatre
      ...(fresh && theatreId && { theatreId }),
      step: Object.values(PACKAGE_STEP).includes(base.step as never) ? base.step : PACKAGE_STEP.WHEN,
    }
  }
  return (
    <BookingProvider storageKey={PACKAGE_BOOKING_STORAGE_KEY} start={start}>
      <KeepPackage packageId={packageId} />
      <TrackStart isNewRef={isNew} />
      {children}
    </BookingProvider>
  )
}

/** Changing the date or guests clears the package from the state (shared reducer): put it back. */
function KeepPackage({ packageId }: { packageId: string }) {
  const { state, dispatch } = useBooking()
  useEffect(() => {
    if (state.packageId !== packageId) dispatch({ type: 'SET_PACKAGE', packageId })
  }, [state.packageId, packageId, dispatch])
  return null
}

/**
 * start_booking for a package booking. It opens straight on the date and theatre step, so
 * useBookingTracking never sees the step move there. A reload of the same booking is not a new start.
 */
function TrackStart({ isNewRef }: { isNewRef: { current: boolean } }) {
  const { state } = useBooking()
  useEffect(() => {
    if (!isNewRef.current) return
    isNewRef.current = false
    trackEvent('start_booking', { packageId: state.packageId, guests: state.guests + state.kids, date: state.date }, { occasion: state.occasion })
    // the package page's "Book" had already named the theatre
    if (state.theatreId) trackEvent('select_theatre', { theatreId: state.theatreId }, { occasion: state.occasion })
  }, [isNewRef, state])
  return null
}
