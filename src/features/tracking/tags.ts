import { hasAnyConsent, hasConsent } from './consent'
import { initGTM } from './dataLayer'
import type { TrackingIds } from '@/features/site/api'

/*
 * Marketing tags set in Admin → Settings → Website, loaded only for the cookie groups the
 * visitor allowed:
 *   - Google Tag Manager: with analytics or marketing; Google consent mode tells the tags
 *     inside the container which groups were allowed
 *   - GA4 (gtag.js): analytics
 *   - Google Ads (gtag.js) and the Meta Pixel (fbevents.js): marketing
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
  fbq('init', pixelId)
  fbq('track', 'PageView')
}

/** Loads every configured tag the visitor allowed, once. Does nothing without consent. */
export function loadMarketingTags(ids: TrackingIds): void {
  if (loaded || !hasAnyConsent()) return
  loaded = ids
  const analytics = hasConsent('analytics')
  const marketing = hasConsent('marketing')
  setGoogleConsent('default')
  initGTM(ids.gtmId)
  loadGtag([analytics && ids.ga4Id, marketing && ids.googleAdsId].filter((id): id is string => Boolean(id)))
  if (marketing) loadMetaPixel(ids.metaPixelId)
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
