import { useEffect, useRef, useSyncExternalStore } from 'react'
import { api } from '@/lib/api/client'
import { config } from '@/lib/config'
import { initialBookingState, type BookingState } from './state/booking.reducer'
import { getAttribution } from '@/features/tracking/attribution'
import { getLanding } from '@/features/landing/landing'

/*
 * Saves the booking form to the backend while the visitor fills it (PUT /booking-drafts/:draftId),
 * from the first thing they enter or pick, on the home page or the booking pages. Nothing is shown on screen and failures are
 * ignored: the booking itself never depends on it.
 */

const ID_KEY = 'bob_booking_draft_id'
const SAVE_DELAY_MS = 1200

// ---------------------------------------------------------------- draft id (one per tab session)

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function draftId(): string {
  try {
    const existing = sessionStorage.getItem(ID_KEY)
    if (existing) return existing
    const id = newId()
    sessionStorage.setItem(ID_KEY, id)
    return id
  } catch {
    return (memoryId ??= newId()) // storage blocked: keep it for this page load
  }
}
let memoryId: string | undefined

/** The next save starts a new draft (the old one became a booking). */
function startNewDraft() {
  memoryId = undefined
  try { sessionStorage.removeItem(ID_KEY) } catch { /* ignore */ }
}

// ---------------------------------------------------------------- what is typed in the details form

/** The details form keeps its values to itself until "Next step"; it reports them here as they are typed. */
/** `names`: the celebration names as "Birthday person: Priya" lines (celebrationNames.ts describeNames) */
export interface TypedDetails { name?: string; mobile?: string; email?: string; names?: string }

let typed: TypedDetails = {}
const listeners = new Set<() => void>()
export const draftDetails = {
  set(next: TypedDetails) {
    typed = { ...typed, ...next }
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => { listeners.delete(l) }
  },
  get: () => typed,
}

/** Forgets the booking being filled in (the customer logged out). */
export function clearDraft() {
  startNewDraft()
  typed = {}
  listeners.forEach((l) => l())
}

// ---------------------------------------------------------------- saving

type DraftPayload = Record<string, unknown>

function payloadFrom(state: BookingState, details: TypedDetails): DraftPayload | null {
  const name = details.name ?? state.customerName
  const mobile = (details.mobile ?? state.customerMobile).replace(/\D/g, '').slice(0, 10)
  const email = details.email ?? state.customerEmail
  // nothing entered or picked yet: opening the page alone is not a booking attempt
  const picked = state.occasion || state.date || state.theatreId || state.guests !== initialBookingState.guests || state.kids > 0
  if (!name.trim() && !mobile && !email.trim() && !picked) return null
  return {
    name: name.slice(0, 100),
    mobile,
    email: email.slice(0, 254),
    ...(state.occasion && { occasion: state.occasion }),
    guests: state.guests,
    kids: state.kids,
    ...(state.date && { date: state.date }),
    theatreId: state.theatreId ?? '',
    slotId: state.slotId ?? '',
    decoration: state.decoration,
    addonIds: state.addonIds,
    // always sent, even empty: a draft without it is from before the food step
    food: state.food,
    couponCode: state.couponCode ?? '',
    // the draft's free-text field: the celebration names typed so far
    personalMessage: (details.names ?? '').slice(0, 500),
    step: state.step,
    // an unfinished booking is a lead too: keep where the visitor came from
    attribution: getAttribution(),
    landing: getLanding(),
  }
}

function send(body: DraftPayload, keepalive = false) {
  const path = `/booking-drafts/${draftId()}`
  if (keepalive) {
    // the page is closing: a normal request could be cut off
    fetch(`${config.apiBaseUrl}${path}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => {})
    return
  }
  api.put<{ saved: boolean; converted: boolean }>(path, body)
    .then((r) => { if (r.converted) startNewDraft() })
    .catch(() => { /* a lost draft save is not worth bothering the visitor */ })
}

/** Sends `payload` when it changes (debounced), and the last changes when the page closes. */
function useSaveDraft(payload: DraftPayload | null) {
  const json = payload ? JSON.stringify(payload) : ''
  const lastSent = useRef('')
  const pending = useRef<DraftPayload | null>(null)

  useEffect(() => {
    if (!payload || json === lastSent.current) return
    pending.current = payload
    const timer = setTimeout(() => {
      lastSent.current = json
      pending.current = null
      send(payload)
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [json]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const flush = () => {
      if (!pending.current) return
      send(pending.current, true)
      pending.current = null
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush() // leaving the booking page inside the site
    }
  }, [])
}

/** Keeps the draft in step with the booking form. */
export function useDraftAutosave(state: BookingState) {
  const details = useSyncExternalStore(draftDetails.subscribe, draftDetails.get, draftDetails.get)
  useSaveDraft(payloadFrom(state, details))
}

/**
 * The home page pickers (occasion, guests, date), saved as they are chosen, before "Book Now".
 * `defaultGuests` is what the picker starts with: left as it is, it is not something entered.
 */
export function usePickerDraft({ occasion, guests, date }: { occasion: string; guests: number; date: string }, defaultGuests: number) {
  const entered = Boolean(occasion || date || guests !== defaultGuests)
  useSaveDraft(entered ? {
    ...(occasion && { occasion }),
    ...(date && { date }),
    guests,
    // how far they are: 0 occasion, 1 guests, 2 date
    step: date ? 2 : guests !== defaultGuests ? 1 : 0,
    attribution: getAttribution(),
    landing: getLanding(),
  } : null)
}
