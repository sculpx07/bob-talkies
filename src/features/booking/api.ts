import { api } from '@/lib/api/client'
import type { Booking } from '@/schemas/booking'
import { withQuery } from '@/lib/api/query'
import type { Slot } from './hooks/useAvailability'
import type { FoodLine } from '@/schemas/food'
import type { Offer } from '@/schemas/offer'
import type { ServerQuote } from './state/booking.reducer'
import { customerSession } from '@/features/auth/session'
import type { Attribution } from '@/features/tracking/attribution'
import type { LandingRef } from '@/features/landing/landing'
import type { Invoice } from '@/features/invoice/types'

export interface QuoteRequest {
  theatreId: string
  date: string
  slotId: string
  guests: number
  decoration?: boolean
  addonIds: string[]
  /** from the food menu */
  food?: FoodLine[]
  couponCode?: string
  /** spend BOB Points (signed-in customer) */
  usePoints?: boolean
  /** the occasion, for coupons limited to some occasions */
  occasion?: string
  /** package booking (/book/package/:id) */
  packageId?: string
  /** package booking: kids under 5 among the guests */
  kids?: number
}

export interface BookingCreateRequest {
  theatreId: string
  date: string
  slotId: string
  occasion: string
  guests: number
  decoration?: boolean
  addonIds: string[]
  /** from the food menu */
  food?: FoodLine[]
  /** package booking (/book/package/:id) */
  packageId?: string
  /** package booking: kids under 5 among the guests */
  kids?: number
  couponCode?: string
  customerName: string
  customerMobile: string
  customerEmail?: string
  specialInstructions?: string
  /** the names the occasion asks for, in order (e.g. the birthday person) */
  celebrationNames: string[]
  consentTnC: boolean
  consentWhatsapp: boolean
  usePoints?: boolean
  /** the ?ref= code of the referral link the customer arrived with */
  referralCode?: string
  /** where this visitor came from: first and last source */
  attribution?: Attribution | null
  /** the campaign landing page (and version) they came through */
  landing?: LandingRef | null
}

export interface PayOrderRequest {
  payFull?: boolean
}

export interface PayOrderResponse {
  bookingId: string
  gatewayOrderId: string
  amount: number
  currency: string
  /** Cashfree: 'sandbox' | 'production'; Razorpay: the key id */
  key: string
  /** the gateway: 'cashfree' (in use) or 'razorpay' (kept for later) */
  provider: 'cashfree' | 'razorpay' | (string & {})
  /** 'test' or 'live' */
  mode?: string
  /** Cashfree: opens its checkout */
  paymentSessionId?: string
  /** when the slot hold ends (ISO); the checkout is closed then, so nobody pays after it */
  holdExpiresAt?: string
  /** shown in Razorpay Checkout */
  name?: string
  description?: string
  prefill?: { name?: string; email?: string; contact?: string }
}

/** Where a Cashfree payment stands, from the backend (which asks Cashfree). */
export type CashfreePaymentStatus = 'paid' | 'pending' | 'failed' | 'refund_pending'

export interface CashfreeVerifyResponse {
  status: CashfreePaymentStatus
  /** booking: it confirms the booking; balance: the rest of a confirmed one */
  purpose: 'booking' | 'balance'
  booking: Booking
}

/** Razorpay Checkout's answer, sent to the backend to verify */
export interface RazorpayVerifyRequest {
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}

/** Entry pass (GET /passes/:token) */
export interface PassData {
  id: string; theatreName: string; date: string; slotStart: string; slotEnd: string;
  guests: number; customerName: string; packageName?: string; totalPaise: number;
  balancePaise: number; status: string; qrCode: string;
}

/** A change to a confirmed booking: the full new selection. */
export interface BookingEditRequest {
  theatreId: string
  date: string
  slotId: string
  /** everyone attending */
  guests: number
  decoration: boolean
  /** website add-on ids; a repeated id adds one more */
  addonIds: string[]
  food: FoodLine[]
}

/** The new bill for a change, before saving. */
export interface BookingEditPreview {
  lineItems: Array<{ label: string; paise: number }>
  totalPaise: number
  previousTotalPaise: number
  differencePaise: number
  paidPaise: number
  balancePaise: number
  /** what the new theatre does not offer, so it is taken off the booking */
  notes: string[]
  /** why the change cannot be saved (empty when it can) */
  problems: string[]
  belowPaid: boolean
}

export const bookingApi = {
  getQuote: (body: QuoteRequest) =>
    api.post<ServerQuote>('/pricing/quote', body, customerSession.token() ?? undefined),

  /** holds the slot; needs the customer's OTP login (sent automatically) */
  createBooking: (body: BookingCreateRequest) =>
    api.post<Booking>('/bookings', body, customerSession.token() ?? undefined),

  getBooking: (id: string) =>
    api.get<Booking>(`/bookings/${encodeURIComponent(id)}`),

  payBooking: (id: string, body: PayOrderRequest) =>
    api.post<PayOrderResponse>(`/bookings/${encodeURIComponent(id)}/pay`, body),

  /** starts a payment for everything still due on a confirmed booking */
  payBalance: (id: string) =>
    api.post<PayOrderResponse>(`/bookings/${encodeURIComponent(id)}/pay-balance`, {}),

  /** asks the backend to check a Cashfree order with Cashfree (after the popup closes, or on the return page) */
  verifyCashfreePayment: (orderId: string) =>
    api.post<CashfreeVerifyResponse>('/payments/cashfree/verify', { orderId }),

  /** verifies a Razorpay Checkout payment (signature + payment lookup) and confirms the booking */
  verifyRazorpayPayment: (body: RazorpayVerifyRequest) =>
    api.post<Booking>('/payments/razorpay/verify', body),

  /** event confirmation & invoice (confirmed bookings only) */
  getInvoice: (id: string) =>
    api.get<Invoice>(`/bookings/${encodeURIComponent(id)}/invoice`),

  getPass: (token: string) =>
    api.get<PassData>(`/passes/${encodeURIComponent(token)}`),

  /** a day's slots the customer's booking could move to (its own time counts as free) */
  moveSlots: (ref: string, theatreId: string, date: string, token: string) =>
    api.get<Slot[]>(withQuery(`/me/bookings/${encodeURIComponent(ref)}/slots`, { theatreId, date }), token),

  /** the new bill for a change to the customer's booking (nothing saved) */
  previewEdit: (ref: string, body: BookingEditRequest, token: string) =>
    api.post<BookingEditPreview>(`/me/bookings/${encodeURIComponent(ref)}/edit-preview`, body, token),

  /** saves the change: re-priced, nothing to pay now (the balance changes) */
  editBooking: (ref: string, body: BookingEditRequest, token: string) =>
    api.patch<Booking>(`/me/bookings/${encodeURIComponent(ref)}`, body, token),

  /** the signed-in customer's bookings */
  myBookings: (token: string) =>
    api.get<{ data: Booking[]; total: number }>('/me/bookings', token),

  /**
   * checks the code against the current selection with the same rules the quote uses;
   * pending: an add-on code whose add-ons are not picked yet (says what to add)
   */
  validateCoupon: (code: string, selection: Partial<QuoteRequest>) =>
    api.post<{ valid: boolean; offer: Offer; pending?: string }>('/coupons/validate', { code, ...selection }),
}
