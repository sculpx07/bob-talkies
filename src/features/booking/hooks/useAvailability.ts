import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { trackAvailabilityCheck } from '@/features/tracking/bookingTracking'
import { availabilityKeys } from '@/lib/api/queryKeys'
import { api } from '@/lib/api/client'
import { withQuery } from '@/lib/api/query'
import { format } from 'date-fns'

/** Slots and calendar from the backend (bob-admin GET /public/availability), built from Admin → Slots & calendar. */
export interface Slot {
  id: string
  start: string
  end: string
  status: 'available' | 'high_demand' | 'booked' | 'held'
  /** price for that date (after the slot offer, if any) */
  pricePaise: number
  /** with a slot offer: the usual price, shown struck through, and the offer's name */
  originalPricePaise?: number
  offerLabel?: string
  /** the option it belongs to, e.g. "3-hour party" (features/booking/slotOptions.ts) */
  option?: string
  /** e.g. "Including screen" */
  note?: string
  durationMinutes?: number
  /** the slot's guest rules (the theatre's unless the slot has its own); its price covers them */
  minGuests?: number
  maxGuests?: number
  /** extra guests above maxGuests at the theatre's "more guests" price (0 = none) */
  extraGuests?: number
}

export interface CalendarDay {
  date: string
  status: 'available' | 'high_demand' | 'offer_date' | 'fully_booked' | 'unavailable'
}

export function useSlots(theatreId: string | null, date: string | null) {
  const query = useQuery({
    queryKey: availabilityKeys.slots(theatreId ?? '', date ?? ''),
    queryFn: () =>
      api.get<Slot[]>(withQuery('/availability', { theatre: theatreId, date })),
    enabled: Boolean(theatreId && date),
    staleTime: 30_000,
  })
  // tracking: the visitor looked at this theatre's slots for this date
  const slots = query.data
  useEffect(() => {
    if (theatreId && date && slots) trackAvailabilityCheck(theatreId, date, slots)
  }, [theatreId, date, slots])
  return query
}

export function useCalendar(theatreId: string | null, month?: string) {
  const m = month ?? format(new Date(), 'yyyy-MM')
  return useQuery({
    queryKey: availabilityKeys.calendar(theatreId ?? '', m),
    queryFn: () =>
      api.get<CalendarDay[]>(withQuery('/availability/calendar', { theatre: theatreId, month: m })),
    enabled: Boolean(theatreId),
    staleTime: 60_000,
  })
}
