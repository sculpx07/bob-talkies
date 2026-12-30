import pages from './sitePages.json'

/** A page with a fixed address and its built-in search-result text. */
export interface SitePage {
  path: string
  /** what staff call it (Admin → Website content → SEO) */
  name: string
  title: string
  description: string
  /** kept out of search engines */
  noindex?: boolean
  /** false = may be indexed, but is not listed in sitemap.xml */
  sitemap?: boolean
}

/** Also read by scripts/seo-data.mjs. A new page needs an entry here and <PageSeo path="…" /> on it. */
export const SITE_PAGES: SitePage[] = pages

export function sitePage(path: string): SitePage {
  const page = SITE_PAGES.find((p) => p.path === path)
  if (!page) throw new Error(`${path} is missing in sitePages.json`)
  return page
}
