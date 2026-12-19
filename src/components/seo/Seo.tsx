import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router-dom'
import { config } from '@/lib/config'
import { useSiteConfig } from '@/features/site/api'

// Pages built by scripts/prerender-seo.mjs carry this page's tags for crawlers that do not run
// JavaScript, marked data-rh. Helmet (on React 19) adds its own copies without clearing those,
// so they go once, before the first page sets its tags.
if (typeof document !== 'undefined') {
  document.head.querySelectorAll('meta[data-rh="true"], link[data-rh="true"]').forEach((el) => el.remove())
}

interface SeoProps {
  title: string
  description: string
  canonical?: string
  ogImage?: string
  /** describes ogImage (og:image:alt), e.g. a blog cover's alt text */
  ogImageAlt?: string
  ogType?: string
  noindex?: boolean
}

export function Seo({ title, description, canonical, ogImage, ogImageAlt, ogType = 'website', noindex }: SeoProps) {
  const fullTitle = title.includes('BOB Talkies') ? title : `${title} | BOB Talkies`
  // the page's own address unless it names another; never the homepage for every page,
  // which would tell search engines all pages are copies of it
  const { pathname } = useLocation()
  const path = canonical ?? (pathname.replace(/\/+$/, '') || '/')
  const url = `${config.siteUrl}${path}`
  // a page's own image, else the default from Admin → Settings → Website, else the logo
  const { data: site } = useSiteConfig()
  const image = ogImage || site?.seo?.ogImageUrl || `${config.siteUrl}/logo.png`

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      <link rel="canonical" href={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      {ogImageAlt && <meta property="og:image:alt" content={ogImageAlt} />}
      <meta property="og:site_name" content="BOB Talkies" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      {ogImageAlt && <meta name="twitter:image:alt" content={ogImageAlt} />}
    </Helmet>
  )
}
