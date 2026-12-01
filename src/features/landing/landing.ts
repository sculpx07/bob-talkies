/*
 * Campaign landing pages (/lp/<slug>, made in Admin → Campaigns).
 * A page can have several versions (A/B test). A visitor is given one by weight and keeps it
 * on later visits, so the versions are compared like for like. The page and version they came
 * through are remembered and sent with tracking events, enquiries and bookings.
 */

export interface LandingVariant {
  key: string
  weight: number
  headline: string
  subheadline: string
  body: string
  bullets: string[]
  image: string
  videoUrl: string
  offerText: string
  couponCode: string
  ctaLabel: string
  ctaType: 'book' | 'enquiry' | 'whatsapp' | 'call'
}

/** GET /public/landing-pages/:slug */
export interface LandingPageData {
  slug: string
  occasion: string
  showEnquiryForm: boolean
  seoTitle: string
  seoDescription: string
  variants: LandingVariant[]
}

/** The landing page a visitor came through. */
export interface LandingRef {
  slug: string
  variant: string
}

const CURRENT_KEY = 'bob_landing'
const VARIANT_KEY = (slug: string) => `bob_lp_${slug}`
/** a booking within this many days still counts for the page */
const REMEMBER_DAYS = 30

/** Picks a version by weight; `roll` is a number from 0 (inclusive) to 1 (exclusive). */
export function pickByWeight(variants: LandingVariant[], roll: number): LandingVariant {
  const total = variants.reduce((sum, v) => sum + Math.max(0, v.weight), 0)
  if (total <= 0) return variants[0]
  let mark = roll * total
  for (const v of variants) {
    mark -= Math.max(0, v.weight)
    if (mark < 0) return v
  }
  return variants[variants.length - 1]
}

/** The version this visitor sees: the one they saw before if it still runs, else a new pick. */
export function chooseVariant(page: LandingPageData): LandingVariant {
  let previous: string | null = null
  try { previous = localStorage.getItem(VARIANT_KEY(page.slug)) } catch { /* ignore */ }
  const kept = page.variants.find((v) => v.key === previous)
  if (kept) return kept
  const picked = pickByWeight(page.variants, Math.random())
  try { localStorage.setItem(VARIANT_KEY(page.slug), picked.key) } catch { /* ignore */ }
  return picked
}

export function rememberLanding(ref: LandingRef): void {
  try { localStorage.setItem(CURRENT_KEY, JSON.stringify({ ...ref, at: Date.now() })) } catch { /* ignore */ }
}

/** The landing page this visitor came through recently, if any. */
export function getLanding(): LandingRef | null {
  try {
    const saved = JSON.parse(localStorage.getItem(CURRENT_KEY) ?? 'null') as (LandingRef & { at: number }) | null
    if (!saved?.slug || Date.now() - saved.at > REMEMBER_DAYS * 24 * 60 * 60 * 1000) return null
    return { slug: saved.slug, variant: saved.variant ?? '' }
  } catch {
    return null
  }
}
