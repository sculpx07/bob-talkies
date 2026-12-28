import type { UserRef } from '@/admin/types/api'
import type { Attribution } from '@/admin/components/ui'
import type { DaySchedule } from '@/admin/features/slots/types'

/** Booking shapes from the bob-admin backend (src/models/booking.model.js). Money is paise. */

export type BookingStatus = 'SLOT_HELD' | 'PAYMENT_PENDING' | 'CONFIRMED' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED' | 'FAILED'
export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid' | 'refunded'
/** Mirrors bob-admin constants/booking.js (stored values; labels in ./constants.ts). */
export type BookingSource =
  | 'website' | 'meta' | 'walk_in' | 'phone' | 'whatsapp' | 'facebook' | 'landing_popup' | 'website_form'
  | 'website_popup' | 'chatbot' | 'wa_meta' | 'wa_google' | 'collect_chat' | 'reference' | 'admin'
export type PaymentMethod =
  | 'ne' | 'c_upi' | 'l_upi' | 'bp' | 'swipe_credit' | 'swipe_debit' | 'cash'
  | 'upi' | 'card' | 'bank_transfer' | 'online'

/** A row in the bookings list (no payments / history). */
export interface BookingListItem {
  id: string
  bookingNumber: string
  status: BookingStatus
  source: BookingSource
  /** the staff member who made a manual booking; null for website bookings */
  createdBy?: UserRef | null
  theatre: string
  theatreName: string
  slot: string
  slotStart: string
  slotEnd: string
  date: string
  occasion: string
  /** everyone attending */
  guests: number
  /** kids among the guests: under 5 when `kidsUnder5` (every 5 count as one guest), else aged 3-10 (older bookings) */
  kids: number
  kidsUnder5?: boolean
  customer: { name: string; mobile: string; email: string }
  totalPaise: number
  amountPaidPaise: number
  balanceDuePaise: number
  paymentStatus: PaymentStatus
  /** money given back (processed refunds, Admin → Payments) */
  refundedPaise?: number
  /** BOB Points spent on it (given back if cancelled / unpaid) and earned when completed */
  rewards?: {
    pointsRedeemed: number
    pointValuePaise: number
    returnedAt: string | null
    pointsEarned: number
    regularBonusPoints?: number
    earnedAt: string | null
  }
  holdExpiresAt: string | null
  createdAt: string
}

export interface BookingPayment {
  id: string
  amountPaise: number
  method: PaymentMethod
  reference: string
  note: string
  receivedAt: string
  recordedBy: UserRef | null
}

export interface BookingLineItem {
  type: 'theatre' | 'extra_guests' | 'decoration' | 'addon' | 'package_addon' | 'food' | 'slot_offer' | 'loyalty' | 'discount' | 'manual_discount' | 'points' | 'tax'
  label: string
  paise: number
  /** GST already inside the prices: shown, not added */
  included: boolean
}

/** The package a booking was made with, as priced then (bob-admin booking.package). */
export interface BookedPackage {
  package: string
  name: string
  tier: string
  includedGuests: number
  /** the package price charged (weekday or weekend) */
  pricePaise: number
  inclusions: string[]
  durationHours?: number | null
  /** decoration came with the package (not charged) */
  decorationIncluded?: boolean
  /** catalogue add-ons the package includes, as booked (no extra charge) */
  addons?: { addon: string; variant: string | null; name: string; quantity: number }[]
}

/** Staff instant discount: a percentage, or a flat amount in paise. */
export type ManualDiscountType = 'percent' | 'flat'
export interface ManualDiscountInput {
  type: ManualDiscountType
  /** percentage, or paise for 'flat' */
  value: number
  reason?: string
}

/** Food as it was booked: an option of an item on the food menu. */
export interface BookingFood {
  option: string
  name: string
  unitPricePaise: number
  quantity: number
  linePaise: number
}

/** GET /bookings/:id */
/** What may still be changed on a booking (Settings → Booking rules). until: null = no limit */
export interface BookingChangeRules {
  theatre: { open: boolean; until: string | null; note: string }
}

export interface BookingDetail extends Omit<BookingListItem, 'theatre' | 'slot'> {
  theatre: { id: string; name: string; slug: string }
  slot: { id: string; startTime: string; endTime: string; label: string }
  decoration: boolean
  addons: Array<{ addon: string; variant: string | null; name: string; unitPricePaise: number; quantity: number; linePaise: number }>
  food: BookingFood[]
  /** null = the theatre's own price */
  package?: BookedPackage | null
  /** given by staff (bookings.discount); discountPaise follows later price changes */
  manualDiscount?: (Required<ManualDiscountInput> & { discountPaise: number; by: UserRef | null }) | null
  /** appliesTo: what it was taken off (missing on older bookings = the whole booking) */
  coupon: { code: string; offer: { id: string; code: string; title: string } | null; discountPaise: number; appliesTo?: 'booking' | 'theatre' | 'addons' } | null
  consentWhatsapp: boolean
  specialInstructions: string
  /** names for the celebration, e.g. [{ label: 'Bride', name: 'Priya' }] */
  celebrationNames?: CelebrationName[]
  cakeRequest: string
  addonRequest: string
  internalNotes: string
  pricing: {
    lineItems: BookingLineItem[]
    subtotalPaise: number
    discountPaise: number
    gstPercent: number
    pricesIncludeGst: boolean
    gstPaise: number
    /** the theatre's rule when booked; older bookings have no type (= percent) */
    advanceType?: 'percent' | 'fixed'
    /** null for a fixed amount */
    advancePercent: number | null
    advancePaise: number
  }
  payments: BookingPayment[]
  confirmedAt: string | null
  completedAt: string | null
  cancellation: { reason: string; at: string; by: UserRef | null; hoursBeforeSlot: number; refundEligible: boolean } | null
  passToken: string | null
  /** set once the booking is confirmed (kept if it is cancelled later) */
  invoice?: { number: string; issuedAt: string } | null
  statusHistory: Array<{ from: BookingStatus | null; to: BookingStatus; at: string; by: UserRef | null; note: string }>
  /** fromTheatre / toTheatre: names, '' when it stayed in the same theatre */
  reschedules: Array<{ fromTheatre?: string; toTheatre?: string; fromDate: string; fromTime: string; toDate: string; toTime: string; reason: string; at: string; by: UserRef | null }>
  /** theatre / time / guests / decoration / add-ons changes (by staff, or by the customer on the website) */
  edits?: Array<{ at: string; by: 'customer' | 'staff'; user: UserRef | null; summary: string; fromTotalPaise: number; toTotalPaise: number }>
  /** marketing source of the visitor who booked (website), or of the enquiry it came from */
  attribution?: Attribution | null
  /** campaign landing page (and A/B version) the customer came through */
  landing?: { slug: string; variant: string } | null
  createdBy: UserRef | null
  updatedBy: UserRef | null
  updatedAt: string
}

export interface BookingListParams {
  page?: number
  limit?: number
  sort?: string
  search?: string
  status?: BookingStatus[]
  theatre?: string
  date?: string
  from?: string
  to?: string
  source?: BookingSource
  paymentStatus?: PaymentStatus
}

/** GET /bookings/board?date= */
/** GET /bookings/board/range?from=&to= (at most 31 days) */
export interface BoardRange {
  from: string
  to: string
  days: DayBoard[]
}

export interface DayBoard {
  date: string
  theatres: DaySchedule[]
}

export interface PaymentInput {
  amountPaise: number
  method: Exclude<PaymentMethod, 'online'>
  reference?: string
  note?: string
}

export interface BookingDetailsInput {
  customer?: Partial<BookingDetail['customer']>
  occasion?: string
  kids?: number
  specialInstructions?: string
  cakeRequest?: string
  addonRequest?: string
  internalNotes?: string
  consentWhatsapp?: boolean
}

/** A reason a booking or change is refused (409 details from the backend). */
export interface BookingIssue {
  code: string
  severity: 'error' | 'warning'
  message: string
}

/** An online payment attempt (Cashfree / Razorpay order, or test-screen payment) for a website booking. */
export interface PaymentAttempt {
  id: string
  provider: 'dev' | 'cashfree' | 'razorpay'
  /** 'test' or 'live' keys / environment */
  mode: string
  orderId: string
  amountPaise: number
  /** booking: the advance or full amount; balance: the rest, paid later on the website */
  purpose: 'booking' | 'balance'
  payFull: boolean
  status: 'created' | 'paid' | 'failed'
  gatewayPaymentId: string
  confirmedVia: '' | 'test_screen' | 'checkout' | 'webhook' | 'reconcile'
  failureReason: string
  lastFailure: { code: string; description: string; at: string } | null
  /** money was taken but could not be kept (hold expired, balance already settled): refund the customer */
  refundNeeded: boolean
  paidAt: string | null
  failedAt: string | null
  createdAt: string
}

/** A name given for the celebration when booking (Admin → Website content → Celebrations → Names to ask). */
export interface CelebrationName {
  label: string
  name: string
}
