import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { trackEvent } from './events'
import { isFirstPageOfSession } from './attribution'

/** Pages the marketing reports count as "key page" views, by category. */
const KEY_PAGES: Array<[RegExp, string]> = [
  [/^\/theatres(\/|$)/, 'theatre'],
  [/^\/celebrations(\/|$)/, 'occasion'],
  [/^\/entertainment(\/|$)/, 'occasion'],
  [/^\/(private-theatre-|anniversary-celebration-|date-night-|proposal-venue-|private-party-hall-|corporate-event-venue-)/, 'occasion'],
  [/^\/vibe-hall$/, 'occasion'],
  [/^\/packages$/, 'package'],
  [/^\/gallery$/, 'gallery'],
  [/^\/offers$/, 'offer'],
  [/^\/rewards$/, 'rewards'],
]

const keyPageCategory = (path: string) => KEY_PAGES.find(([pattern]) => pattern.test(path))?.[1]

/** What a clicked link is, when it is a call or WhatsApp link. */
function contactLink(target: EventTarget | null): { kind: 'call' | 'whatsapp'; label: string } | null {
  const link = target instanceof Element ? target.closest('a[href]') : null
  const href = link?.getAttribute('href') ?? ''
  const label = (link?.getAttribute('aria-label') || link?.textContent || '').trim().slice(0, 80)
  if (/^tel:/i.test(href)) return { kind: 'call', label }
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(href) || /^whatsapp:/i.test(href)) return { kind: 'whatsapp', label }
  return null
}

/**
 * Site-wide tracking that does not belong to one page (mounted once in the layout):
 *   - page_view for every page opened (visits per page in Reports → Website)
 *   - view_landing_page for the first page of a visit, view_key_page for theatre / occasion /
 *     package / gallery / offers / rewards pages
 *   - click_to_call and click_whatsapp for every tel: and WhatsApp link, wherever it is
 * A click only shows intent: connected calls and WhatsApp conversations are counted elsewhere.
 */
export function TrackingListener() {
  const { pathname } = useLocation()

  useEffect(() => {
    // campaign pages (/lp/...) send their own view_landing_page, with the version shown
    const first = isFirstPageOfSession()
    trackEvent('page_view', { page: pathname })
    if (first && !pathname.startsWith('/lp/')) trackEvent('view_landing_page', { page: pathname })
    const category = keyPageCategory(pathname)
    if (category) trackEvent('view_key_page', { category, page: pathname })
  }, [pathname])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const contact = contactLink(e.target)
      if (!contact) return
      trackEvent(contact.kind === 'call' ? 'click_to_call' : 'click_whatsapp', { page: window.location.pathname, label: contact.label })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return null
}
