import { getChoice, hasAnyConsent, hasConsent } from './consent'
import { initGTM } from './dataLayer'
import type { TrackingIds } from '@/features/site/api'

/*
 * Marketing tags set in Admin → Settings → Website. They load on the first page, before the
 * visitor answers the cookie banner, in a "consent denied" state, so Google Tag Assistant, the
 * Meta Pixel Helper and the ad platforms' own checks can find them:
 *   - Google Tag Manager, GA4 and Google Ads: Google consent mode v2 starts every group as
 *     denied (no cookies, no ad data) and is updated when the visitor chooses
 *   - Meta Pixel: starts with fbq('consent', 'revoke'), so it sends nothing until the visitor
 *     allows marketing cookies
 * A visitor who already refused every group gets no tags at all.
 * If GA4, Google Ads or the Pixel are also set up inside GTM, every visit is counted twice:
 * the admin screen says so. GA4 counts page changes of this single-page site itself
 * (enhanced measurement, on by default); the Meta Pixel is told about each one here.
 */

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue: unknown[][]; push: Fbq; loaded: boolean; version: string }

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    fbq?: Fbq
    _fbq?: Fbq
  }
}

interface Conversion {
  bookingNumber: string
  /** booking total, in paise */
  valuePaise: number
}

let loaded: TrackingIds | null = null
let gtagScript = false
let pending: Conversion[] = []

function addScript(src: string): void {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.appendChild(script)
}

/** gtag() queues into the dataLayer; GTM and gtag.js both read it. */
function ensureGtag(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer ?? []
  window.gtag ??= function gtag() {
    // gtag.js reads the `arguments` object itself, not an array copy
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments as unknown as Record<string, unknown> & { event: string })
  }
  return window.gtag
}

const granted = (yes: boolean) => (yes ? 'granted' : 'denied')

/** Google consent mode from the visitor's choice; must run before GTM or gtag.js load. */
function setGoogleConsent(mode: 'default' | 'update'): void {
  const marketing = hasConsent('marketing')
  ensureGtag()('consent', mode, {
    analytics_storage: granted(hasConsent('analytics')),
    ad_storage: granted(marketing),
    ad_user_data: granted(marketing),
    ad_personalization: granted(marketing),
  })
}

function loadGtag(ids: string[]): void {
  if (!ids.length) return
  const gtag = ensureGtag()
  if (!gtagScript) {
    gtagScript = true
    gtag('js', new Date())
    addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids[0])}`)
  }
  ids.forEach((id) => gtag('config', id))
}

function loadMetaPixel(pixelId: string): void {
  if (!pixelId || window.fbq) return
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue.push(args)
  } as Fbq
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  fbq.queue = []
  window.fbq = fbq
  window._fbq = fbq
  addScript('https://connect.facebook.net/en_US/fbevents.js')
  // held back until the visitor allows marketing cookies
  fbq('consent', hasConsent('marketing') ? 'grant' : 'revoke')
  fbq('init', pixelId)
  fbq('track', 'PageView')
}

/**
 * Loads every configured tag once (consent denied until the visitor accepts), and after that
 * passes each new cookie choice on to Google and Meta. Skipped for a visitor who refused everything.
 */
export function syncMarketingTags(ids: TrackingIds): void {
  if (!loaded) {
    if (getChoice() !== null && !hasAnyConsent()) return
    loaded = ids
    setGoogleConsent('default')
    initGTM(ids.gtmId)
    loadGtag([ids.ga4Id, ids.googleAdsId].filter(Boolean))
    loadMetaPixel(ids.metaPixelId)
  } else {
    setGoogleConsent('update')
    window.fbq?.('consent', hasConsent('marketing') ? 'grant' : 'revoke')
  }
  if (!hasAnyConsent()) return
  const queued = pending
  pending = []
  queued.forEach(sendConversion)
}

/** The Meta Pixel counts the first page itself; later page changes are sent here. */
export function trackPageChange(): void {
  if (loaded?.metaPixelId && hasConsent('marketing')) window.fbq?.('track', 'PageView')
}

const readCookie = (name: string) => document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1)

/** Meta's browser and click ids (_fbp / _fbc cookies) for the server copy of a purchase; none without marketing consent. */
export function metaBrowserIds(): { fbp?: string; fbc?: string } {
  if (!hasConsent('marketing')) return {}
  const fbp = readCookie('_fbp')
  const fbc = readCookie('_fbc')
  return { ...(fbp && { fbp }), ...(fbc && { fbc }) }
}

const SENT_KEY = 'bob_conversions_sent'

/** Booking numbers already reported from this browser, so a refresh of the thank-you page does not repeat them. */
function alreadySent(bookingNumber: string): boolean {
  try {
    const sent: string[] = JSON.parse(localStorage.getItem(SENT_KEY) ?? '[]')
    if (sent.includes(bookingNumber)) return true
    localStorage.setItem(SENT_KEY, JSON.stringify([...sent, bookingNumber].slice(-50)))
    return false
  } catch {
    return false
  }
}

function sendConversion({ bookingNumber, valuePaise }: Conversion): void {
  if (!loaded || alreadySent(bookingNumber)) return
  const value = Math.round(valuePaise) / 100
  const { ga4Id, googleAdsId, googleAdsLabel, metaPixelId } = loaded
  const marketing = hasConsent('marketing')
  if (window.gtag && marketing && googleAdsId && googleAdsLabel) {
    window.gtag('event', 'conversion', { send_to: `${googleAdsId}/${googleAdsLabel}`, value, currency: 'INR', transaction_id: bookingNumber })
  }
  if (window.gtag && hasConsent('analytics') && ga4Id) {
    window.gtag('event', 'purchase', { transaction_id: bookingNumber, value, currency: 'INR' })
  }
  if (window.fbq && marketing && metaPixelId) {
    // same event id as the server copy (Meta Conversions API), so Meta counts the pair once
    window.fbq('track', 'Purchase', { value, currency: 'INR' }, { eventID: `${bookingNumber}:booking_confirmed` })
  }
}

/**
 * A confirmed booking, for the tags loaded directly (Google Ads conversion, GA4 purchase, Meta
 * Purchase). Sent once per booking; waits if the tags are still loading. GTM gets its own copy
 * through the dataLayer (trackOutcome).
 */
export function trackBookingConversion(conversion: Conversion): void {
  if (!hasAnyConsent()) return
  if (loaded) sendConversion(conversion)
  else pending.push(conversion)
}
