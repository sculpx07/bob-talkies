import { api } from '@/lib/api/client'

/**
 * A booking our team prepared and sent to the customer (from Sculpx CRM, on WhatsApp): they open
 * /pay/<code>, the slot is held for them, and they pay it like a website booking.
 * Backend: bob-admin services/bookingOffer.service.js (GET /offers/:token, POST /offers/:token/hold).
 */
export type PayLinkStatus = 'awaiting_confirmation' | 'awaiting_payment' | 'paid' | 'expired' | 'cancelled'

export interface PayLink {
  status: PayLinkStatus
  number: string
  theatre: string
  date: string
  startTime: string
  endTime: string
  guests: number
  occasion: string
  decoration: boolean
  customerName: string
  lineItems: { label: string; paise: number; included: boolean }[]
  totalPaise: number
  advancePaise: number
  /** the running hold: pay it with POST /bookings/:ref/pay */
  hold: { bookingRef: string; expiresAt: string; status: string } | null
  /** paid: the booking */
  bookingRef: string | null
}

export const payLinkApi = {
  get: (token: string) => api.get<PayLink>(`/offers/${encodeURIComponent(token)}`),
  /** holds the slot for the hold time; a running hold is reused */
  hold: (token: string) => api.post<PayLink>(`/offers/${encodeURIComponent(token)}/hold`, {}),
}
