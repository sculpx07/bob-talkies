import type { UserRef } from '@/admin/types/api'

/** Offer from bob-admin (src/models/offer.model.js). Money is paise. */

export type DiscountType = 'flat' | 'percent'
export type OfferStatus = 'active' | 'scheduled' | 'expired' | 'inactive' | 'exhausted'
/** What the discount is taken off: the whole booking (theatre + add-ons), the theatre price only, or add-ons only */
export type CouponScope = 'booking' | 'theatre' | 'addons'

export interface Offer {
  id: string
  code: string
  title: string
  description: string
  badge: string
  image: string
  discountType: DiscountType
  /** flat: paise; percent: 1-100 */
  discountValue: number
  /** percent only */
  maxDiscountPaise: number | null
  /** measured on the part the coupon applies to */
  minOrderPaise: number | null
  /** missing on offers saved before scopes = booking */
  appliesTo?: CouponScope
  /** appliesTo addons: categories it works for; empty = every add-on */
  addonCategories?: Array<{ id: string; name: string; slug: string }>
  /** empty = every theatre */
  theatres: Array<{ id: string; name: string; slug: string }>
  /** 0 = Sunday ... 6 = Saturday */
  applicableDays: number[]
  /** occasion slugs it works for; empty = every occasion */
  occasions: string[]
  firstBookingOnly: boolean
  validFrom: string
  validUntil: string
  /** null = unlimited */
  usageLimit: number | null
  perCustomerLimit: number | null
  usedCount: number
  isActive: boolean
  isPublic: boolean
  sortOrder: number
  status: OfferStatus
  createdBy: UserRef | string | null
  updatedBy: UserRef | string | null
  createdAt: string
  updatedAt: string
}

export type OfferInput = Omit<Offer, 'id' | 'image' | 'theatres' | 'addonCategories' | 'usedCount' | 'status' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'> & {
  theatres: string[]
  addonCategories: string[]
}

export interface OfferListParams {
  page?: number
  limit?: number
  sort?: string
  search?: string
  status?: OfferStatus
  discountType?: DiscountType
}

export interface OfferStats {
  total: number
  byStatus: Record<OfferStatus, number>
}

/** POST /offers/preview */
export interface OfferPreview {
  offer: { id: string; code: string; title: string; status: OfferStatus; appliesTo: CouponScope; appliesToLabel: string }
  input: { theatre: string | null; date: string; subtotalPaise: number }
  applicable: boolean
  reason: string | null
  discountPaise: number
  totalAfterDiscountPaise: number
  /** rules that need the customer's history, enforced at checkout */
  checkedAtCheckout: string[]
}

/** One booking made with a code (GET /offers/:id/redemptions). */
export interface OfferRedemption {
  id: string
  bookingNumber: string
  status: import('@/admin/features/bookings/types').BookingStatus
  source: import('@/admin/features/bookings/types').BookingSource
  date: string
  slotStart: string
  theatreName: string
  occasion: string
  guests: number
  customer: { name: string; mobile: string; email?: string }
  /** counted: the booking was confirmed with the code, so it used up one redemption */
  coupon: { code: string; discountPaise: number | null; counted: boolean }
  totalPaise: number
  amountPaidPaise: number
  createdAt: string
}

export interface OfferRedemptionReport {
  offer: Pick<Offer, 'id' | 'code' | 'title' | 'usageLimit' | 'usedCount'>
  summary: { bookings: number; redemptions: number; onlineRedemptions: number; discountPaise: number; revenuePaise: number }
  bookings: OfferRedemption[]
  pagination: import('@/admin/types/api').Pagination
}
