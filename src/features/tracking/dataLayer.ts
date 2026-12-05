import { hasAnyConsent } from './consent'
import { getLastTouch } from './attribution'

type DataLayerEvent = Record<string, unknown> & { event: string }

declare global {
  interface Window {
    dataLayer: DataLayerEvent[]
  }
}

function ensureDataLayer(): void {
  window.dataLayer = window.dataLayer ?? []
}

/** The latest campaign source, under the names GTM variables usually read. */
function campaignFields(): Record<string, string> {
  const t = getLastTouch()
  if (!t) return {}
  const fields: Record<string, string | undefined> = {
    channel: t.channel, utm_source: t.source, utm_medium: t.medium, utm_campaign: t.campaign,
    utm_term: t.term, utm_content: t.content,
  }
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => Boolean(v))) as Record<string, string>
}

/** Pushes to GTM's dataLayer. Does nothing until the visitor has allowed analytics or marketing cookies. */
export function pushDataLayer(event: DataLayerEvent): void {
  if (!hasAnyConsent()) return
  ensureDataLayer()
  window.dataLayer.push({ ...campaignFields(), ...event })
}

let gtmLoaded = false

/**
 * Loads Google Tag Manager once, after consent. Tags inside the container follow Google consent
 * mode, which tags.ts sets from the visitor's choice before this runs.
 */
export function initGTM(gtmId: string): void {
  if (!gtmId || gtmLoaded || !hasAnyConsent()) return
  gtmLoaded = true
  ensureDataLayer()
  window.dataLayer.push({ event: 'gtm.js', 'gtm.start': Date.now() })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`
  document.head.appendChild(script)
}
