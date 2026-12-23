import { useCallback } from 'react'
import { config } from '@/lib/config'
import { customerSession } from '@/features/auth/session'
import { pushDataLayer } from './dataLayer'
import { allowsFirstPartyTracking, getConsent } from './consent'
import { anonymousId, getAttribution, sessionId } from './attribution'
import { getLanding } from '@/features/landing/landing'

/*
 * Website tracking events (the event list agreed with BOB Talkies; backend: bob-admin constants/tracking.js).
 *
 * Website events are what the visitor did here (intent). They go to two places:
 *   - GTM's dataLayer, once the visitor has accepted cookies (GA4 / Google Ads / Meta Pixel tags read it)
 *   - our own backend (POST /track/event), unless the visitor declined cookies
 * Outcomes (an enquiry saved, a payment received, a booking confirmed) are recorded by the
 * backend itself. trackOutcome() only mirrors them to the dataLayer with the same event id,
 * so browser and server copies of one event can be matched instead of counted twice.
 */

export type WebEvent =
  | 'page_view' | 'view_landing_page' | 'view_key_page'
  | 'select_occasion' | 'select_guest_count' | 'start_booking' | 'check_availability'
  | 'select_theatre' | 'select_date_time' | 'view_addons' | 'add_addon' | 'apply_coupon'
  | 'view_offer_code' | 'copy_offer_code'
  | 'submit_customer_details' | 'begin_checkout' | 'click_to_call' | 'click_whatsapp' | 'payment_initiated'
  | 'view_referral_code' | 'copy_referral_code' | 'share_referral_code'

export type OutcomeEvent = 'submit_enquiry' | 'request_callback' | 'payment_success' | 'booking_confirmed'

type Detail = string | number | boolean | null | undefined
export type EventParams = Record<string, Detail>

export interface EventContext {
  /** the booking's reference on this site (our backend only; never sent to GTM) */
  bookingRef?: string
  occasion?: string | null
  theatre?: string | null
  /** money in paise */
  valuePaise?: number
}

/** Short flat values only, so one event stays small. */
function clean(params: EventParams): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {}
  for (const [key, value] of Object.entries(params).slice(0, 30)) {
    if (value === undefined) continue
    out[key] = typeof value === 'string' ? value.slice(0, 300) : value
  }
  return out
}

const newEventId = () => `web:${crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`

const toRupees = (paise: number) => Math.round(paise) / 100

export function trackEvent(name: WebEvent, params: EventParams = {}, context: EventContext = {}): void {
  const eventId = newEventId()
  const details = clean(params)
  const { bookingRef, occasion, theatre, valuePaise } = context

  const landing = getLanding()
  pushDataLayer({
    event: name,
    event_id: eventId,
    ...details,
    ...(landing && { landing_page: landing.slug, landing_variant: landing.variant }),
    ...(occasion && { occasion }),
    ...(theatre && { theatre }),
    ...(valuePaise !== undefined && { value: toRupees(valuePaise), currency: 'INR' }),
  })

  // our own counts: sent unless the visitor refused analytics cookies
  if (!allowsFirstPartyTracking()) return
  const consent = getConsent()
  const token = customerSession.token()
  try {
    fetch(`${config.apiBaseUrl}/track/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      keepalive: true, // still sent when the click leaves the page (a call or WhatsApp link)
      body: JSON.stringify({
        event: name,
        eventId,
        occurredAt: new Date().toISOString(),
        sessionId: sessionId(),
        anonymousId: anonymousId(),
        pageUrl: window.location.href.slice(0, 600),
        pagePath: window.location.pathname.slice(0, 300),
        ...(bookingRef && { bookingRef }),
        ...(occasion && { occasion }),
        ...(theatre && { theatre }),
        ...(valuePaise !== undefined && { valuePaise: Math.round(valuePaise) }),
        params: details,
        attribution: getAttribution(),
        landing: getLanding(),
        consent,
      }),
    }).catch(() => { /* tracking never gets in the visitor's way */ })
  } catch { /* ignore */ }
}

const viewedCodes = new Set<string>()

/** view_offer_code, once per code in a page load (the same code shows in several places). */
export function trackOfferCodeView(code: string, source: string): void {
  if (!code || viewedCodes.has(code)) return
  viewedCodes.add(code)
  trackEvent('view_offer_code', { code, source })
}

const OUTCOME_SENT_KEY = 'bob_outcomes_sent'

/** Event ids already mirrored from this browser, so a refresh of the thank-you page does not repeat them. */
function alreadySent(eventId: string): boolean {
  try {
    const sent: string[] = JSON.parse(localStorage.getItem(OUTCOME_SENT_KEY) ?? '[]')
    if (sent.includes(eventId)) return true
    localStorage.setItem(OUTCOME_SENT_KEY, JSON.stringify([...sent, eventId].slice(-50)))
    return false
  } catch {
    return false
  }
}

/**
 * Mirrors an outcome the backend has confirmed to the dataLayer (once per event id).
 * `transactionId` is the booking number or lead id; the event id is "<transactionId>:<event>".
 */
export function trackOutcome(name: OutcomeEvent, transactionId: string, params: EventParams = {}, valuePaise?: number): void {
  if (!transactionId) return
  const eventId = `${transactionId}:${name}`
  if (alreadySent(eventId)) return
  pushDataLayer({
    event: name,
    event_id: eventId,
    transaction_id: transactionId,
    ...clean(params),
    ...(valuePaise !== undefined && { value: toRupees(valuePaise), currency: 'INR' }),
  })
}

export function useTrackEvent() {
  return useCallback((name: WebEvent, params: EventParams = {}, context: EventContext = {}) => {
    trackEvent(name, params, context)
  }, [])
}
