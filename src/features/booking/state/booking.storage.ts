import type { BookingState } from './booking.reducer'

/** The normal booking flow (/book). Other flows keep their own copy under their own key. */
export const BOOKING_STORAGE_KEY = 'bob_booking_state'
/** The package booking flow (/book/package/:id), kept apart from /book. */
export const PACKAGE_BOOKING_STORAGE_KEY = 'bob_package_booking_state'

export function saveBookingState(state: BookingState, key = BOOKING_STORAGE_KEY): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(state))
  } catch {
    // ignore
  }
}

export function loadBookingState(key = BOOKING_STORAGE_KEY): Partial<BookingState> | null {
  try {
    const v = sessionStorage.getItem(key)
    return v ? (JSON.parse(v) as Partial<BookingState>) : null
  } catch {
    return null
  }
}

export function clearBookingState(key = BOOKING_STORAGE_KEY): void {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // ignore
  }
}

/** After a payment comes back from the gateway (which flow it was is not known there): clears both. */
export function clearAllBookingStates(): void {
  clearBookingState(BOOKING_STORAGE_KEY)
  clearBookingState(PACKAGE_BOOKING_STORAGE_KEY)
}
