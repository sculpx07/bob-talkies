import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react'
import { bookingReducer, initialBookingState, type BookingState, type BookingAction } from './booking.reducer'
import { saveBookingState, loadBookingState, BOOKING_STORAGE_KEY } from './booking.storage'
import { useBookingTracking } from '@/features/tracking/bookingTracking'

interface BookingContextValue {
  state: BookingState
  dispatch: React.Dispatch<BookingAction>
  /** where this flow's progress is kept (each flow has its own) */
  storageKey: string
}

const BookingContext = createContext<BookingContextValue | null>(null)

/**
 * The booking being built, kept in sessionStorage under `storageKey`.
 * The app wraps everything in one for /book; another flow (the package booking) wraps its page
 * in its own, with its own key, so the two never share or overwrite each other's progress.
 * `start` is applied over the saved state when the provider mounts.
 */
export function BookingProvider({ children, storageKey = BOOKING_STORAGE_KEY, start }: {
  children: ReactNode
  storageKey?: string
  start?: (saved: BookingState) => BookingState
}) {
  const [state, dispatch] = useReducer(bookingReducer, undefined, () => {
    const saved = { ...initialBookingState, ...(loadBookingState(storageKey) ?? {}) }
    return start ? start(saved) : saved
  })

  useEffect(() => {
    saveBookingState(state, storageKey)
  }, [state, storageKey])

  useBookingTracking(state)

  return (
    <BookingContext.Provider value={{ state, dispatch, storageKey }}>
      {children}
    </BookingContext.Provider>
  )
}

export function useBooking() {
  const ctx = useContext(BookingContext)
  if (!ctx) throw new Error('useBooking must be inside BookingProvider')
  return ctx
}
