import { useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { useSiteConfig, type PromoStrip } from './api'

/** Height of the offer strip in px; the fixed header starts this far down while the strip is in view. */
export const PROMO_STRIP_HEIGHT = 36

const DISMISSED_KEY = 'bob_promo_dismissed'
const listeners = new Set<() => void>()

/** The strip text the visitor closed in this browser session ('' = none); new text shows again. */
function dismissedText(): string {
  try { return sessionStorage.getItem(DISMISSED_KEY) ?? '' } catch { return '' }
}

export function dismissPromo(text: string): void {
  try { sessionStorage.setItem(DISMISSED_KEY, text) } catch { /* ignore */ }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

const onPages = (promo: PromoStrip, pathname: string) =>
  promo.pages === 'all' || pathname === '/' || pathname === '/book' || pathname.startsWith('/book/')

/** The offer strip from Admin → Settings → Website, when it should show on this page; else null. */
export function usePromoStrip(): PromoStrip | null {
  const { data } = useSiteConfig()
  const { pathname } = useLocation()
  const dismissed = useSyncExternalStore(subscribe, dismissedText, () => '')
  const promo = data?.promo
  if (!promo?.text || dismissed === promo.text || !onPages(promo, pathname)) return null
  return promo
}
