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
 * The fixed pages with their built-in title and description, shared with the pages themselves
 * (components/seo/PageSeo.tsx) and Admin → Website content → SEO, where staff can replace them.
 * `noindex`: kept out of search engines. `sitemap: false`: may be indexed, but is not listed.
 */
export const SITE_PAGES = JSON.parse(readFileSync(resolve(root, 'src/features/site/sitePages.json'), 'utf8'))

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
