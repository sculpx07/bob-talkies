import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { FoodLine } from '@/schemas/food'
import { useDebouncedValue } from '@/admin/hooks/useDebouncedValue'
import type { BookedPackage, BookingIssue, BookingLineItem, ManualDiscountInput } from './types'

/** One add-on line in a booking or quote request. */
export interface AddonLine {
  addon: string
  /** required for add-ons with sizes */
  variant?: string
  quantity: number
}

export interface QuoteInput {
  theatre: string
  date: string
  slot: string
  /** everyone attending, kids included */
  guests: number
  decoration: boolean
  addons: AddonLine[]
  food: FoodLine[]
  couponCode?: string
  /** gives the regular-customer discount, and shows their BOB Points */
  customerMobile?: string
  /** spend the customer's BOB Points */
  usePoints?: boolean
  /** price a change to this existing booking (its package and instant discount are kept) */
  booking?: string
  /** a package (Silver, Gold, ...): its price replaces the slot's */
  package?: string
  /** staff instant discount */
  manualDiscount?: Omit<ManualDiscountInput, 'reason'>
}

/** POST /pricing/quote (bob-admin src/services/pricing.service.js). Money is paise. */
export interface Quote {
  bookable: boolean
  issues: BookingIssue[]
  /** what moving a booking to this theatre takes off it (add-ons or a coupon not offered there) */
  notes: string[]
  theatre: { id: string; name: string }
  slot: { id: string; startTime: string; endTime: string }
  date: string
  isWeekend: boolean
  lineItems: BookingLineItem[]
  addons: Array<{ addonId: string; variant: { id: string; label: string } | null; name: string; unitPricePaise: number; quantity: number; linePaise: number }>
  /** appliesToLabel: '' (whole booking), 'the theatre price', 'add-ons' or category names */
  coupon: { code: string; applied: boolean; reason: string | null; discountPaise: number; appliesToLabel?: string; checkedAtCheckout?: string[] } | null
  /** the package priced, or null */
  package: (BookedPackage & { id: string }) | null
  /** the instant discount and what it takes off */
  manualDiscount: { type: ManualDiscountInput['type']; value: number; label: string; discountPaise: number } | null
  /** regular-customer discount: why it is (not) given */
  loyalty?: { enabled: boolean; eligible: boolean; applied: boolean; completedBookings: number; needed: number; discountPaise: number; label: string; reason: string; bonusPoints: number }
  /** BOB Points of the customer (by mobile): balance, how many this booking can take, what it earns */
  points?: { enabled: boolean; balance: number; usable: number; used: number; discountPaise: number; pointValuePaise: number; earnPoints: number; regularBonusPoints: number; label: string }
  breakdown: { subtotalPaise: number; discountPaise: number; loyaltyPaise?: number; manualDiscountPaise?: number; gstPercent: number; pricesIncludeGst: boolean; gstPaise: number }
  totalPaise: number
  /** the theatre's advance rule; advancePercent is null for a fixed amount */
  advanceType: 'percent' | 'fixed'
  advancePercent: number | null
  advancePaise: number
  balancePaise: number
  allowFullPayment: boolean
}

/** Quote errors staff may knowingly override (backend ADMIN_OVERRIDABLE_ISSUES). */
export const OVERRIDABLE_ISSUES = ['TOO_SOON', 'DATE_TOO_FAR', 'ADDON_LEAD_TIME']

export const blockingIssues = (q: Quote) => q.issues.filter((i) => i.severity === 'error')

/** True when every blocking issue can be overridden. */
export const onlyOverridable = (q: Quote) => blockingIssues(q).every((i) => OVERRIDABLE_ISSUES.includes(i.code))

/**
 * Live price for the current selection. Re-quotes shortly after the selection
 * stops changing; null input (selection incomplete) skips the request.
 */
export function useQuote(input: QuoteInput | null) {
  const debounced = useDebouncedValue(input, 300)
  return useQuery({
    queryKey: ['quote', debounced],
    queryFn: () => api.post<Quote>('/pricing/quote', debounced),
    enabled: Boolean(debounced),
    placeholderData: keepPreviousData,
    staleTime: 0,
    retry: false,
  })
}
