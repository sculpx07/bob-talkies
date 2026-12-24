/*
 * Where a visitor came from (UTMs, ad click ids, referrer), kept in this browser.
 *   first touch: how they first found BOB Talkies. Written once, never overwritten.
 *   last touch:  the latest identifiable source. A plain direct visit does not replace it.
 * Sent with enquiries, booking drafts, bookings and tracking events (bob-admin
 * models/schemas/attribution.schema.js).
 */

const FIRST_KEY = 'bob_utm_first'
const LAST_KEY = 'bob_utm_last'
const SESSION_SEEN_KEY = 'bob_attr_seen'
const SESSION_ID_KEY = 'bob_sid'
const ANON_ID_KEY = 'bob_aid'

/** "campaign" needs evidence (a UTM or an ad click id); otherwise the referrer decides. Never a guessed campaign. */
export type Channel = 'campaign' | 'organic' | 'referral' | 'direct'

export interface Touch {
  channel: Channel
  source?: string
  medium?: string
  campaign?: string
  term?: string
  content?: string
  gclid?: string
  gbraid?: string
  wbraid?: string
  fbclid?: string
  referrer?: string
  /** full URL of the page the visit started on */
  landingPage?: string
  /** referral code from a ?ref= link */
  ref?: string
  capturedAt: string
}

export interface Attribution {
  first: Touch | null
  last: Touch | null
}

const SEARCH_ENGINES = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia|brave)\./i
/** Coming back from a payment page is not a new source. */
const IGNORED_REFERRERS = /(^|\.)(razorpay\.com|rzp\.io|cashfree\.com)$/i
/** Where the gateway sends the customer back: the referrer there can be any bank's page. */
const PAYMENT_RETURN_PATH = '/book/payment-return'

const clip = (value: string | null | undefined, max: number) => (value ? value.trim().slice(0, max) || undefined : undefined)

/** The referrer, only when it is another website. */
function externalReferrer(): string | undefined {
  try {
    if (!document.referrer) return undefined
    const host = new URL(document.referrer).hostname
    if (host === window.location.hostname || IGNORED_REFERRERS.test(host)) return undefined
    return document.referrer.slice(0, 600)
  } catch {
    return undefined
  }
}

/** This page load as a touch. */
export function readTouch(): Touch {
  const q = new URLSearchParams(window.location.search)
  const referrer = externalReferrer()
  const touch: Touch = {
    channel: 'direct',
    source: clip(q.get('utm_source'), 100),
    medium: clip(q.get('utm_medium'), 100),
    campaign: clip(q.get('utm_campaign'), 150),
    term: clip(q.get('utm_term'), 150),
    content: clip(q.get('utm_content'), 150),
    gclid: clip(q.get('gclid'), 200),
    gbraid: clip(q.get('gbraid'), 200),
    wbraid: clip(q.get('wbraid'), 200),
    fbclid: clip(q.get('fbclid'), 200),
    referrer,
    landingPage: window.location.href.slice(0, 600),
    ref: clip(q.get('ref'), 50),
    capturedAt: new Date().toISOString(),
  }
  // fbclid alone is not a campaign: Facebook and Instagram add it to unpaid links too
  const tagged = Boolean(touch.source || touch.medium || touch.campaign || touch.gclid || touch.gbraid || touch.wbraid)
  if (tagged) touch.channel = 'campaign'
  else if (referrer && SEARCH_ENGINES.test(new URL(referrer).hostname)) touch.channel = 'organic'
  else if (referrer || touch.ref || touch.fbclid) touch.channel = 'referral'
  return touch
}

/** Touches saved by the earlier version of this file used utm_source, landing_page, captured_at ... */
function toTouch(raw: unknown): Touch | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, string | undefined>
  if (r.channel) return raw as Touch
  const touch: Touch = {
    channel: 'direct',
    source: r.utm_source, medium: r.utm_medium, campaign: r.utm_campaign, term: r.utm_term, content: r.utm_content,
    gclid: r.gclid, fbclid: r.fbclid, referrer: r.referrer, landingPage: r.landing_page, ref: r.ref,
    capturedAt: r.captured_at ?? new Date().toISOString(),
  }
  if (touch.source || touch.medium || touch.campaign || touch.gclid || touch.fbclid) touch.channel = 'campaign'
  else if (touch.referrer || touch.ref) touch.channel = 'referral'
  return touch
}

function read(key: string): Touch | null {
  try {
    const value = localStorage.getItem(key)
    return value ? toTouch(JSON.parse(value)) : null
  } catch {
    return null
  }
}

function write(key: string, touch: Touch) {
  try { localStorage.setItem(key, JSON.stringify(touch)) } catch { /* storage blocked: attribution is best effort */ }
}

export const getFirstTouch = () => read(FIRST_KEY)
export const getLastTouch = () => read(LAST_KEY)

/** What is sent with an enquiry, a booking draft, a booking and every tracking event. */
export function getAttribution(): Attribution | null {
  const first = getFirstTouch()
  const last = getLastTouch()
  return first || last ? { first, last } : null
}

/**
 * Called once when the site loads. A tagged link (UTM / click id / ?ref=) always counts;
 * anything else counts once per tab session, so moving around the site or reloading a
 * page is not read as a new visit. Coming back from a payment is never a new source.
 */
export function initAttribution(): void {
  // a tracking link only forwards to its tagged destination; counting it too would make the first visit "direct"
  if (window.location.pathname.startsWith('/q/')) return
  if (window.location.pathname === PAYMENT_RETURN_PATH) {
    // also covers a later reload in this tab, which still reports the gateway as referrer
    try { sessionStorage.setItem(SESSION_SEEN_KEY, '1') } catch { /* ignore */ }
    return
  }
  const touch = readTouch()
  const identifiable = touch.channel !== 'direct'
  let seen = false
  try {
    seen = sessionStorage.getItem(SESSION_SEEN_KEY) === '1'
    sessionStorage.setItem(SESSION_SEEN_KEY, '1')
  } catch { /* ignore */ }
  if (seen && touch.channel !== 'campaign' && !touch.ref) return

  if (!getFirstTouch()) write(FIRST_KEY, touch)
  if (identifiable || !getLastTouch()) write(LAST_KEY, touch)
}

// ---------------------------------------------------------------- visitor ids (random, not personal data)

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

const memory: Record<string, string> = {}
function idIn(storage: () => Storage, key: string): string {
  try {
    const store = storage()
    const existing = store.getItem(key)
    if (existing) return existing
    const id = randomId()
    store.setItem(key, id)
    return id
  } catch {
    return (memory[key] ??= randomId()) // storage blocked: keep it for this page load
  }
}

/** One per tab session. */
export const sessionId = () => idIn(() => sessionStorage, SESSION_ID_KEY)
/** One per browser. */
export const anonymousId = () => idIn(() => localStorage, ANON_ID_KEY)

/** True the first time it is asked in a tab session (the landing page view). */
export function isFirstPageOfSession(): boolean {
  try {
    if (sessionStorage.getItem('bob_landed') === '1') return false
    sessionStorage.setItem('bob_landed', '1')
    return true
  } catch {
    return false
  }
}
