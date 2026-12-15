import type { UserRef } from '@/admin/types/api'
import type { BookingStatus } from '@/admin/features/bookings/types'

/** Shapes from bob-admin: slot, slotBlock, specialDate models and the schedule service. Money is paise. */

export interface TheatreRef {
  id: string
  name: string
  slug: string
}

export type SlotOfferDiscountType = 'percent' | 'flat'

/** Automatic discount on a slot's price (e.g. "Happy hours" 20% off). */
export interface SlotOffer {
  isActive: boolean
  label: string
  discountType: SlotOfferDiscountType
  /** percent: 1-90; flat: paise */
  discountValue: number
  days: number[]
  /** optional YYYY-MM-DD range, both ends included */
  validFrom: string | null
  validUntil: string | null
}

export interface Slot {
  id: string
  theatre: TheatreRef
  startTime: string // "HH:mm"
  endTime: string // at or before startTime = ends after midnight
  label: string
  /** option the slot belongs to, e.g. "3-hour party" ('' = the theatre's usual slots) */
  option: string
  /** shown with the slot on the website, e.g. "Including screen" */
  note: string
  /** guest rules (the slot price covers min to max); null = the theatre's */
  minGuests: number | null
  maxGuests: number | null
  /** extra guests above the max; null = the theatre's number, 0 = none */
  extraGuests: number | null
  daysOfWeek: number[] // 0 = Sunday ... 6 = Saturday
  /** null = use the theatre's price */
  weekdayPricePaise: number | null
  weekendPricePaise: number | null
  /** null = no slot offer */
  offer: SlotOffer | null
  startMinutes: number
  durationMinutes: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface SlotInput {
  theatre?: string // create only
  startTime: string
  endTime: string
  label: string
  /** option the slot belongs to, e.g. "3-hour party" ('' = the theatre's usual slots) */
  option: string
  /** shown with the slot on the website, e.g. "Including screen" */
  note: string
  /** guest rules (the slot price covers min to max); null = the theatre's */
  minGuests: number | null
  maxGuests: number | null
  /** extra guests above the max; null = the theatre's number, 0 = none */
  extraGuests: number | null
  daysOfWeek: number[]
  weekdayPricePaise: number | null
  weekendPricePaise: number | null
  offer: SlotOffer | null
  isActive: boolean
}

export interface SlotBlock {
  id: string
  /** null = every theatre */
  theatre: TheatreRef | null
  /** null = the whole day */
  slot: Pick<Slot, 'id' | 'startTime' | 'endTime' | 'label'> | null
  startDate: string
  endDate: string
  reason: string
  createdBy: UserRef | null
  createdAt: string
}

export interface SlotBlockInput {
  theatre: string | null
  slot: string | null
  startDate: string
  endDate: string
  reason: string
}

export type SpecialDateType = 'high_demand' | 'offer_date'

export interface SpecialDate {
  id: string
  theatre: TheatreRef | null
  date: string
  type: SpecialDateType
  note: string
  createdAt: string
}

export type ScheduleSlotStatus = 'open' | 'blocked' | 'held' | 'booked'

/**
 * Someone tried to book the slot on the website but did not finish (bookings board, red):
 * an unfinished booking form, or a hold that was never paid. mobile is '' when not typed in full.
 */
export interface SlotAttempt {
  kind: 'unfinished_form' | 'unpaid_booking'
  name: string
  mobile: string
  /** when they last touched it */
  at: string
  guests: number | null
  /** unfinished form: furthest step reached, and the lead made from it */
  step?: number
  leadId?: string | null
  /** unpaid hold: the booking */
  bookingId?: string
  bookingNumber?: string
  source?: string
}

/** GET /slots/schedule?theatre=&date= */
export interface DaySchedule {
  date: string
  dayOfWeek: number
  isWeekend: boolean
  theatre: TheatreRef & { isActive: boolean }
  dayBlocked: { id: string; reason: string } | null
  specialDate: { id: string; type: SpecialDateType; note: string } | null
  slots: Array<{
    id: string
    startTime: string
    endTime: string
    label: string
    /** option the slot belongs to, e.g. "3-hour party" ('' = none), and its note */
    option: string
    note: string
    durationMinutes: number
    /** the slot's guest rules (the theatre's where the slot has none) */
    minGuests: number
    maxGuests: number
    /** extra guests above it at perGuestPaise (theatre "more guests"; 0 = none) */
    extraGuests: number
    perGuestPaise: number
    pricePaise: number
    priceSource: 'slot' | 'theatre'
    /** the slot offer that applies on this date, with the price after it */
    offer: { label: string; discountPaise: number; pricePaise: number } | null
    status: ScheduleSlotStatus
    blockReason: string | null
    booking: {
      id: string
      bookingNumber: string
      status: BookingStatus
      customerName: string
      customerMobile?: string
      guests: number
      holdExpiresAt: string | null
    } | null
    /** bookings board only: people who tried to book this slot but did not finish */
    attempts?: SlotAttempt[]
  }>
}
