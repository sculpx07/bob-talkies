#!/usr/bin/env node
/*
 * Runs after `vite build`. For every public page it writes dist/<page>/index.html: a copy of
 * dist/index.html with that page's title, description, canonical link and share tags (Open Graph,
 * Twitter) already in the <head>. WhatsApp, Facebook and LinkedIn previews (and search engines that
 * do not run JavaScript) read these; browsers load the same app from the same scripts, and the
 * app's own <Seo> takes over the tags (they carry data-rh, react-helmet-async's marker, so Helmet
 * replaces them instead of adding a second copy).
 *
 * Hosting serves a real file before falling back to the app: Vercel checks the file system before
 * the rewrites in vercel.json (/theatres/delight -> dist/theatres/delight/index.html), and
 * public/.htaccess does the same on Apache. Pages not listed here (booking, pass, unknown
 * URLs) keep the plain dist/index.html.
 *
 * The page text comes from the API at build time, so a change made in the admin reaches these
 * files with the next build (bob-admin can request one: SITE_DEPLOY_HOOK_URL). Never fails the build.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { SEARCH_PAGES, SITE_PAGES, loadSiteData, root, siteUrl } from './seo-data.mjs'

const dist = resolve(root, 'dist')

const HOME_TITLE = 'BOB Talkies — Premium Private Theatre in Hyderabad'
const HOME_DESCRIPTION = 'Book a private theatre in Hyderabad for birthdays, anniversaries, proposals and date nights. 4K projection, Dolby Atmos, decoration and photography.'

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
/** same rule as src/components/seo/Seo.tsx */
const fullTitle = (t) => (t.includes('BOB Talkies') ? t : `${t} | BOB Talkies`)
const absolute = (url) => (!url ? '' : /^https?:\/\//i.test(url) ? url : `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`)

const inr = (paise) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(paise / 100)

/** The <head> of one page, as the page's <Seo> would set it. `path` null = no canonical / og:url. */
function headTags({ title, description, path, image, imageAlt = '', type = 'website', noindex = false }) {
  const t = escapeHtml(fullTitle(clean(title)))
  const d = escapeHtml(clean(description))
  const img = escapeHtml(image)
  const alt = escapeHtml(clean(imageAlt))
  const url = path === null ? null : escapeHtml(siteUrl + path)
  const tag = (html) => `    ${html.replace(/^<(\w+)/, '<$1 data-rh="true"')}`
  return {
    title: t,
    tags: [
      tag(`<meta name="description" content="${d}" />`),
      noindex && tag(`<meta name="robots" content="noindex,nofollow" />`),
      url && tag(`<link rel="canonical" href="${url}" />`),
      tag(`<meta property="og:title" content="${t}" />`),
      tag(`<meta property="og:description" content="${d}" />`),
      tag(`<meta property="og:type" content="${type}" />`),
      url && tag(`<meta property="og:url" content="${url}" />`),
      tag(`<meta property="og:image" content="${img}" />`),
      alt && tag(`<meta property="og:image:alt" content="${alt}" />`),
      tag(`<meta property="og:site_name" content="BOB Talkies" />`),
      tag(`<meta name="twitter:card" content="summary_large_image" />`),
      tag(`<meta name="twitter:title" content="${t}" />`),
      tag(`<meta name="twitter:description" content="${d}" />`),
      tag(`<meta name="twitter:image" content="${img}" />`),
      alt && tag(`<meta name="twitter:image:alt" content="${alt}" />`),
    ].filter(Boolean).join('\n'),
  }
}

/** dist/index.html with the page's tags in place of the built-in title and description. */
function render(template, page) {
  const { title, tags } = headTags(page)
  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    // the built-in description, and the tags of an earlier run (so running twice is harmless)
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/\s*<(?:meta|link) data-rh="true"[^>]*>/g, '')
    .replace(/\s*<\/head>/, `\n${tags}\n  </head>`)
}

function write(path, html) {
  const file = path === '/' ? resolve(dist, 'index.html') : resolve(dist, `.${path}`, 'index.html')
  if (!file.startsWith(dist)) return // slugs are checked already; belt and braces
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

async function main() {
  const indexFile = resolve(dist, 'index.html')
  if (!existsSync(indexFile)) throw new Error('dist/index.html not found (run vite build first)')
  const template = readFileSync(indexFile, 'utf8')

  const { theatres, celebrations, posts, config } = await loadSiteData('seo')
  const defaultImage = absolute(config?.seo?.ogImageUrl) || `${siteUrl}/logo.png`
  const pages = []

  // the homepage file is also the app's fallback for every other URL, so it names no canonical URL
  // (the app adds it once it knows the page)
  pages.push({ path: '/', canonical: null, title: config?.seo?.homeTitle || HOME_TITLE, description: config?.seo?.homeDescription || HOME_DESCRIPTION })

  // the text from Admin → Website content → SEO, else the built-in one
  for (const p of SITE_PAGES) {
    const saved = config?.pageSeo?.[p.path]
    pages.push({ path: p.path, noindex: p.noindex, title: saved?.title || p.title, description: saved?.description || p.description })
  }

  for (const t of theatres) {
    pages.push({
      path: `/theatres/${t.slug}`,
      title: t.seoTitle || `${t.name} | BOB Talkies - Private Theatre Hyderabad`,
      description: t.seoDescription || `Book ${t.name} at BOB Talkies. ${t.screenSize} screen, ${t.soundSystem}. Starting from ${inr(t.startingPricePaise ?? 0)}.`,
      image: t.ogImage || t.images?.[0],
    })
  }

  const celebrationPage = (c, path) => ({
    path,
    title: c.seoTitle || `Book for ${c.label} in Hyderabad | BOB Talkies`,
    description: c.seoDescription || c.description || c.subheading || c.heading || '',
    image: c.heroImage,
  })
  // entertainment items live at /entertainment/<slug>, celebrations at /celebrations/<slug>
  const pathOf = (c) => `/${c.kind === 'entertainment' ? 'entertainment' : 'celebrations'}/${c.slug}`
  for (const c of celebrations) pages.push(celebrationPage(c, pathOf(c)))
  for (const [landing, slug] of Object.entries(SEARCH_PAGES)) {
    const c = celebrations.find((x) => x.slug === slug)
    if (c) pages.push(celebrationPage(c, `/${landing}`))
  }

  for (const p of posts) {
    pages.push({
      path: `/blog/${p.slug}`,
      title: p.seoTitle || p.title,
      description: p.seoDescription || p.excerpt || '',
      image: p.ogImage || p.coverImage,
      imageAlt: p.coverImageAlt || p.title,
      type: 'article',
    })
  }

  for (const page of pages) {
    write(page.path, render(template, {
      ...page,
      path: page.canonical === null ? null : page.path,
      image: absolute(page.image) || defaultImage,
    }))
  }
  console.log(`[seo] wrote page heads for ${pages.length} pages (${theatres.length} theatres, ${celebrations.length} celebrations, ${posts.length} blog posts)`)
}

main().catch((err) => {
  // share previews are not worth a failed deploy
  console.warn(`[seo] skipped: ${err.message}`)
})
