/*
 * The booking state's `step` numbers, shared by /book, the package booking, the saved draft and
 * the tracking (bob-admin constants/abandonedBooking.js has the same numbers). 0-2 are picked on the home page (occasion,
 * guests, date); 5 is retired.
 */
export const BOOKING_STEP = {
  THEATRE: 3,
  DETAILS: 4,
  CAKE: 6,
  ADDONS: 7,
  FOOD: 8,
  PAY: 9,
} as const
