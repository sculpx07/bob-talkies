import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { FoodLine } from '@/schemas/food'
import type { Paginated } from '@/admin/types/api'
import { scheduleKeys } from '@/admin/features/slots/api'
import { dashboardKeys } from '@/admin/features/dashboard/api'
import type { BookingChangeRules, BookingDetail, BookingDetailsInput, BookingListItem, BookingListParams, BookingSource, BoardRange, PaymentAttempt, PaymentInput } from './types'
import type { AddonLine } from './quote'
import type { Invoice } from '@/features/invoice/types'

export const bookingKeys = {
  all: ['bookings'] as const,
  lists: () => [...bookingKeys.all, 'list'] as const,
  list: (params: BookingListParams) => [...bookingKeys.lists(), params] as const,
  board: (from: string, to: string) => [...bookingKeys.all, 'board', from, to] as const,
  detail: (id: string) => [...bookingKeys.all, 'detail', id] as const,
}

type BookingReply = { booking: BookingDetail }

// ---------------------------------------------------------------- queries

export function useBookings(params: BookingListParams) {
  return useQuery({
    queryKey: bookingKeys.list(params),
    queryFn: ({ signal }) => api.get<Paginated<'bookings', BookingListItem>>('/bookings', { ...params }, signal),
    placeholderData: keepPreviousData,
  })
}

/** The board for each day of a period (one day, a week, a month or a custom range). */
export function useBoard({ from, to }: { from: string; to: string }) {
  return useQuery({
    queryKey: bookingKeys.board(from, to),
    queryFn: () => api.get<BoardRange>('/bookings/board/range', { from, to }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000, // holds expire and new bookings arrive
  })
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: bookingKeys.detail(id),
    queryFn: ({ signal }) => api.get<BookingReply>(`/bookings/${id}`, undefined, signal).then((r) => r.booking),
  })
}

/** What may still be changed, asked when "Change booking" opens (it depends on the time). */
export function useBookingChangeRules(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...bookingKeys.detail(id), 'change-rules'] as const,
    queryFn: ({ signal }) => api.get<BookingChangeRules>(`/bookings/${id}/change-rules`, undefined, signal),
    enabled,
    staleTime: 0,
  })
}

/** Event confirmation & invoice (confirmed bookings; numbered on first view if needed). */
export function useBookingInvoice(id: string) {
  return useQuery({
    queryKey: [...bookingKeys.detail(id), 'invoice'] as const,
    queryFn: ({ signal }) => api.get<{ invoice: Invoice }>(`/bookings/${id}/invoice`, undefined, signal).then((r) => r.invoice),
    retry: false,
  })
}

// ---------------------------------------------------------------- mutations

/**
 * Any booking change can move money and free / take slots, so it refreshes the
 * booking lists, the board, the slot calendar and the dashboard.
 */
export function useOnBookingChanged() {
  const qc = useQueryClient()
  return (booking?: BookingDetail) => {
    if (booking) qc.setQueryData(bookingKeys.detail(booking.id), booking)
    qc.invalidateQueries({ queryKey: bookingKeys.lists() })
    qc.invalidateQueries({ queryKey: [...bookingKeys.all, 'board'] })
    qc.invalidateQueries({ queryKey: [...bookingKeys.all, 'calendar'] })
    qc.invalidateQueries({ queryKey: scheduleKeys.all })
    qc.invalidateQueries({ queryKey: dashboardKeys.all })
  }
}

/** POST /bookings/:id/<action>, replying with the booking. */
function useBookingAction<TInput>(path: (id: string) => string, method: 'post' | 'patch' = 'post') {
  const onChanged = useOnBookingChanged()
  return useMutation({
    mutationFn: ({ id, ...input }: TInput & { id: string }) =>
      api[method]<BookingReply>(path(id), input).then((r) => r.booking),
    onSuccess: onChanged,
  })
}

export const useUpdateBookingDetails = () => useBookingAction<BookingDetailsInput>((id) => `/bookings/${id}`, 'patch')
export const useConfirmBooking = () => useBookingAction<{ payment?: PaymentInput; note?: string }>((id) => `/bookings/${id}/confirm`)
export const useCancelBooking = () => useBookingAction<{ reason: string }>((id) => `/bookings/${id}/cancel`)
export const useCompleteBooking = () => useBookingAction<{ note?: string }>((id) => `/bookings/${id}/complete`)
export const useMarkNoShow = () => useBookingAction<{ note?: string }>((id) => `/bookings/${id}/no-show`)
export const useAddPayment = () => useBookingAction<PaymentInput>((id) => `/bookings/${id}/payments`)

export function useRemovePayment() {
  const onChanged = useOnBookingChanged()
  return useMutation({
    mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) =>
      api.delete<BookingReply>(`/bookings/${id}/payments/${paymentId}`).then((r) => r.booking),
    onSuccess: onChanged,
  })
}

export interface CreateBookingInput {
  /** spend the customer's BOB Points (by their mobile) */
  usePoints?: boolean
  theatre: string
  date: string
  slot: string
  guests: number
  kids: number
  decoration: boolean
  addons: AddonLine[]
  food: FoodLine[]
  couponCode?: string
  customer: { name: string; mobile: string; email: string }
  occasion: string
  specialInstructions: string
  cakeRequest: string
  addonRequest: string
  internalNotes: string
  consentWhatsapp: boolean
  source: Exclude<BookingSource, 'website'>
  /** confirm now, or hold the slot while payment is awaited */
  mode: 'confirm' | 'hold'
  payment?: PaymentInput
  allowOverride: boolean
}

export function useCreateBooking() {
  const onChanged = useOnBookingChanged()
  return useMutation({
    mutationFn: (input: CreateBookingInput) => api.post<BookingReply>('/bookings', input).then((r) => r.booking),
    onSuccess: onChanged,
  })
}

/** Change the theatre / date / slot, guests, decoration, add-ons or food; the booking is re-priced, the advance stays. */
export function useChangeBooking() {
  const onChanged = useOnBookingChanged()
  return useMutation({
    mutationFn: ({ id, ...input }: {
      id: string; guests: number; kids: number; decoration: boolean; addons: AddonLine[]; food: FoodLine[]; allowOverride: boolean
      /** only when it moves */
      theatre?: string; date?: string; slot?: string; reason?: string
    }) =>
      api.patch<{ booking: BookingDetail; previousTotalPaise: number; differencePaise: number; notes: string[] }>(`/bookings/${id}/extras`, input),
    onSuccess: (r) => onChanged(r.booking),
  })
}

export function useRescheduleBooking() {
  const onChanged = useOnBookingChanged()
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string; date: string; slot: string; reason: string; allowOverride?: boolean }) =>
      api.post<{ booking: BookingDetail; newSlotPriceTodayPaise: number; priceDifferencePaise: number }>(`/bookings/${id}/reschedule`, input),
    onSuccess: (r) => onChanged(r.booking),
  })
}

/** Online payment attempts of a booking, newest first (website bookings). */
export function usePaymentAttempts(id: string) {
  return useQuery({
    queryKey: [...bookingKeys.detail(id), 'payment-attempts'] as const,
    queryFn: ({ signal }) => api.get<{ attempts: PaymentAttempt[] }>(`/bookings/${id}/payment-attempts`, undefined, signal).then((r) => r.attempts),
  })
}
