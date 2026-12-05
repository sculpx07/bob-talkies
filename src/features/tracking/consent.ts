/*
 * The visitor's cookie choice, per group (Admin → Settings → Website → Cookie consent):
 *   - essential: always on (booking, sign-in, this choice itself)
 *   - analytics: GA4 and the site's own visit counts
 *   - marketing: Meta Pixel, Google Ads, and the server copy sent to Meta
 * Kept in localStorage with the banner version; raising the version in admin asks everyone again.
 */

const CONSENT_KEY = 'bob_consent'

export type ConsentCategory = 'analytics' | 'marketing'

export interface ConsentChoice {
  analytics: boolean
  marketing: boolean
  /** banner version the visitor answered */
  version: number
}

/** Summary used by the rest of the site (and stored with each tracking event). */
export type ConsentState = 'pending' | 'all' | 'analytics' | 'marketing' | 'none'

/** What the site currently offers, from the website settings (both until they load). */
let offered = { analytics: true, marketing: true, version: 1 }

export function setConsentRules(rules: { analytics: boolean; marketing: boolean; version: number }): void {
  offered = rules
}

function read(): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY)
    if (!raw) return null
    // choices saved before groups existed
    if (raw === 'accepted') return { analytics: true, marketing: true, version: 1 }
    if (raw === 'declined') return { analytics: false, marketing: false, version: 1 }
    const c = JSON.parse(raw) as Partial<ConsentChoice>
    return { analytics: Boolean(c.analytics), marketing: Boolean(c.marketing), version: Number(c.version) || 1 }
  } catch {
    return null
  }
}

/** The visitor's choice for the current banner version, or null when they still have to choose. */
export function getChoice(): ConsentChoice | null {
  const c = read()
  return c && c.version >= offered.version ? c : null
}

export function getConsent(): ConsentState {
  const c = getChoice()
  if (!c) return 'pending'
  const a = c.analytics && offered.analytics
  const m = c.marketing && offered.marketing
  return a && m ? 'all' : a ? 'analytics' : m ? 'marketing' : 'none'
}

/** True when the visitor allowed this group (and the site offers it). */
export function hasConsent(category: ConsentCategory): boolean {
  const c = getChoice()
  return Boolean(c && c[category] && offered[category])
}

/** Allowed to use any tag at all (GTM loads for either group). */
export const hasAnyConsent = () => hasConsent('analytics') || hasConsent('marketing')

/** The site's own visit counts: sent unless the visitor refused analytics. */
export function allowsFirstPartyTracking(): boolean {
  const c = getChoice()
  return !c || (c.analytics && offered.analytics)
}

export function saveChoice(choice: { analytics: boolean; marketing: boolean }): ConsentChoice {
  const saved = { analytics: choice.analytics && offered.analytics, marketing: choice.marketing && offered.marketing, version: offered.version }
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(saved))
  } catch {
    // private mode: the banner shows again next visit
  }
  window.dispatchEvent(new CustomEvent('bob:consent', { detail: saved }))
  return saved
}
