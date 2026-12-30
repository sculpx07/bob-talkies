import { useSiteConfig } from '@/features/site/api'
import { sitePage } from '@/features/site/sitePages'
import { Seo } from './Seo'

/** <Seo> of a fixed page: the text from Admin → Website content → SEO, else its built-in one (sitePages.json). */
export function PageSeo({ path }: { path: string }) {
  const { data } = useSiteConfig()
  const page = sitePage(path)
  const saved = data?.pageSeo?.[path]
  return <Seo title={saved?.title || page.title} description={saved?.description || page.description} canonical={path} noindex={page.noindex} />
}
