#!/usr/bin/env node
/*
 * Writes public/sitemap.xml before `vite build`: the public pages of the site plus every live
 * theatre (/theatres/<slug>), celebration (/celebrations/<slug>) and blog post (/blog/<slug>)
 * from the API. Settings and page list: scripts/seo-data.mjs. Never fails the build.
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { SEARCH_PAGES, SITE_PAGES, loadSiteData, root, siteUrl } from './seo-data.mjs'

const xmlEscape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const day = (d) => (d && !Number.isNaN(Date.parse(d)) ? new Date(d).toISOString().slice(0, 10) : null)

async function main() {
  const { theatres, celebrations, posts } = await loadSiteData('sitemap')
  const today = new Date().toISOString().slice(0, 10)

  /** [path, priority, lastmod] */
  const entries = [
    ['/', '1.0'],
    ...SITE_PAGES.filter((p) => !p.noindex && p.sitemap !== false).map((p) => [p.path, '0.7']),
    ...Object.keys(SEARCH_PAGES).map((p) => [`/${p}`, '0.7']),
    ...theatres.map((t) => [`/theatres/${t.slug}`, '0.8']),
    ...celebrations.map((c) => [`/${c.kind === 'entertainment' ? 'entertainment' : 'celebrations'}/${c.slug}`, '0.8']),
    ...posts.map((p) => [`/blog/${p.slug}`, '0.6', day(p.updatedAt) ?? day(p.publishedAt)]),
  ]
  const seen = new Set()
  const urls = entries.filter(([p]) => !seen.has(p) && seen.add(p)).map(([p, priority, lastmod]) =>
    `  <url>\n    <loc>${xmlEscape(siteUrl + p)}</loc>\n    <lastmod>${lastmod ?? today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`
  )
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`

  writeFileSync(resolve(root, 'public/sitemap.xml'), xml)
  console.log(`[sitemap] wrote public/sitemap.xml with ${urls.length} pages (${theatres.length} theatres, ${celebrations.length} celebrations, ${posts.length} blog posts)`)
}

main().catch((err) => {
  // a sitemap problem must never stop a deploy
  console.warn(`[sitemap] skipped: ${err.message}`)
})
