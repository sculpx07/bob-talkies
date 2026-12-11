/*
 * What the build-time SEO scripts share: the site's settings, the public pages and their
 * titles, and the theatres / celebrations / blog posts from the API.
 *   - generate-sitemap.mjs (before `vite build`) writes public/sitemap.xml
 *   - prerender-seo.mjs    (after  `vite build`) writes dist/<page>/index.html with that page's
 *     title, description, canonical and share tags, for crawlers that do not run JavaScript
 *     (WhatsApp / Facebook / LinkedIn previews, Bing and others).
 *
 * Settings come from the environment (Vercel / CI), else from .env.production.local,
 * .env.production, .env.local or .env, as Vite reads them:
 *   VITE_SITE_URL      https://bobtalkies.com
 *   VITE_API_BASE_URL  <server>/api/v1/public
 * When the API cannot be reached the dynamic pages are left out: the build never fails over SEO.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const TIMEOUT_MS = 5000

/** KEY=value lines of a .env file (no expansion, quotes stripped). */
function parseEnvFile(file) {
  const path = resolve(root, file)
  if (!existsSync(path)) return {}
  const out = {}
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*?)\s*$/)
    if (m && !line.trimStart().startsWith('#')) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
  }
  return out
}

// same precedence as Vite in production mode: process env first
const fileEnv = Object.assign({}, ...['.env', '.env.local', '.env.production', '.env.production.local'].map(parseEnvFile))
const env = (key, fallback = '') => process.env[key] || fileEnv[key] || fallback

export const siteUrl = env('VITE_SITE_URL', 'https://bobtalkies.com').replace(/\/+$/, '')
export const apiBase = env('VITE_API_BASE_URL').replace(/\/+$/, '')

/**
 * Public, indexable pages (src/app/router.tsx) with the title and description each page gives
 * its <Seo>. Booking, account, pass and legal pages (noindex) are left out.
 * Keep in step with the pages when their wording changes.
 */
export const STATIC_PAGES = [
  ['/theatres', 'Our Private Theatres | BOB Talkies Hyderabad', 'Explore 5 premium private theatres in Hyderabad — from intimate 2-person suites to grand 40-person celebration halls. 4K, Dolby Atmos, full decoration and photography.'],
  ['/celebrations', 'Celebrations — Every Occasion at BOB Talkies', 'From birthdays and anniversaries to proposals and baby showers — BOB Talkies has a perfect private theatre experience for every celebration in Hyderabad.'],
  ['/entertainment', 'Entertainment — Screenings, Sports & Group Nights at BOB Talkies', 'Movie premieres, marathons, match screenings, karaoke and corporate events on a giant private screen with Dolby Atmos sound at BOB Talkies, Hyderabad.'],
  ['/packages', 'Packages & Pricing | BOB Talkies', 'Explore BOB Talkies private theatre packages — Silver, Gold, Diamond and Platinum. Find the perfect package for your celebration in Hyderabad.'],
  ['/offers', 'Offers & Discounts | BOB Talkies', 'Current offers and discount coupons for private theatre bookings at BOB Talkies, Hyderabad.'],
  ['/gallery', 'Gallery | BOB Talkies Private Theatre', 'See photos and videos from real celebrations at BOB Talkies — birthdays, anniversaries, proposals and more.'],
  ['/reviews', 'Customer Reviews | BOB Talkies', 'See what customers are saying about their private theatre experience at BOB Talkies, Hyderabad. Real Google reviews from our guests.'],
  ['/locations', 'Our Locations | BOB Talkies Hyderabad', 'Find BOB Talkies private theatre locations in Hyderabad. Currently located in Kukatpally.'],
  ['/locations/kukatpally', 'BOB Talkies Kukatpally | Private Theatre Hyderabad', 'BOB Talkies private theatre in Kukatpally, Hyderabad. 5 private theatres for 2–40 guests. Easy to reach, free parking.'],
  ['/vibe-hall', 'Vibe Hall: Private Celebration & Event Venue | BOB Talkies', 'Vibe Hall at BOB Talkies, Kukatpally: a private hall with a 180-inch cinematic screen, 3000W sound and 4K visuals for celebrations, group events and corporate gatherings.'],
  ['/personalise', 'Personalise Your Surprise | BOB Talkies — Private Theatre Hyderabad', 'Create unforgettable personalised screen experiences — from birthday surprises and proposals to memory reels and video wishes on the big private theatre screen.'],
  ['/rewards', 'BOB Rewards — Earn Points, Perks & More | BOB Talkies', 'BOB Rewards: earn BOB Points on every celebration, refer friends for bonus points, enjoy repeat-guest perks and pay part of your next booking with points.'],
  ['/about', "About BOB Talkies | Hyderabad's Premium Private Theatre", "Learn about BOB Talkies — Hyderabad's most loved private theatre experience for birthdays, anniversaries, proposals and celebrations."],
  ['/contact', 'Contact Us | BOB Talkies', "Get in touch with BOB Talkies — Hyderabad's premium private theatre. We're here to help plan your celebration."],
  ['/faq', 'Frequently Asked Questions | BOB Talkies', 'Got questions about booking a private theatre at BOB Talkies? Find answers to all your questions about booking, payment, cancellation, food, decorations and more.'],
  ['/blog', 'Blog | BOB Talkies — Private Theatre Tips & Celebration Ideas', 'Celebration ideas, planning guides and inspiration for birthdays, anniversaries, proposals and more from the BOB Talkies blog.'],
].map(([path, title, description]) => ({ path, title, description }))

/** Search landing pages: each shows a celebration (src/pages/occasion/OccasionPage.tsx SEO_SLUG_MAP). */
export const SEARCH_PAGES = {
  'private-theatre-hyderabad': 'birthday',
  'private-theatre-kukatpally': 'birthday',
  'private-theatre-birthday-hyderabad': 'birthday',
  'private-theatre-for-couples': 'date-night',
  'anniversary-celebration-hyderabad': 'anniversary',
  'date-night-hyderabad': 'date-night',
  'proposal-venue-hyderabad': 'proposal',
  'private-party-hall-hyderabad': 'friends',
  'corporate-event-venue-hyderabad': 'corporate',
}

/** GET <api><path> as JSON, or null (with a warning) when it fails. */
export async function fetchJson(path, label = 'seo') {
  if (!apiBase) return null
  try {
    const res = await fetch(`${apiBase}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn(`[${label}] could not load ${apiBase}${path} (${err.message}); leaving those pages out`)
    return null
  }
}

const isSlug = (s) => typeof s === 'string' && /^[a-z0-9-]+$/.test(s)
const listOf = (data) => (Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : []).filter((x) => isSlug(x?.slug))

/**
 * Theatres, celebrations and entertainment items, blog posts and the site settings, from the API
 * (empty when it is unreachable). Celebrations and entertainment come from their own endpoints;
 * pages are made for both, so they are returned as one list (each item keeps its kind).
 */
export async function loadSiteData(label) {
  if (!apiBase) console.warn(`[${label}] VITE_API_BASE_URL is not set; static pages only`)
  const [theatres, celebrations, entertainment, blog, config] = await Promise.all([
    fetchJson('/theatres', label),
    fetchJson('/celebrations', label),
    fetchJson('/entertainment', label),
    fetchJson('/blog', label),
    fetchJson('/config', label),
  ])
  // a backend from before the split sends both kinds from /celebrations and has no /entertainment
  const occasions = [...listOf(celebrations), ...listOf(entertainment)]
  const unique = occasions.filter((c, i) => occasions.findIndex((x) => x.slug === c.slug) === i)
  return { theatres: listOf(theatres), celebrations: unique, posts: listOf(blog), config: config ?? null }
}
