import { useAuth } from '@/admin/auth/AuthProvider'
import { useSettings, useUpdateSettings } from '@/admin/features/settings/api'
import { useSaveTheatreSeo, useTheatreOptions } from '@/admin/features/theatres/api'
import { PERMISSIONS } from '@/admin/types/permissions'
import { SITE_PAGES } from '@/features/site/sitePages'
import { celebrationApi, usePageSeo, useSavePageSeo } from './api'

export type SeoGroup = 'pages' | 'theatres' | 'celebrations' | 'entertainment'

export interface SeoText {
  title: string
  description: string
}

/** One page of the website in Website content → SEO, wherever its texts are stored. */
export interface SeoRow extends SeoText {
  group: SeoGroup
  name: string
  path: string
  /** the built-in texts, used while the page's own are empty */
  fallback: SeoText
  /** the homepage always has its own texts */
  required?: boolean
  /** kept out of search engines; the texts still show in the browser tab and shared links */
  noindex?: boolean
  canEdit: boolean
  save: (text: SeoText) => Promise<unknown>
}

/**
 * Every page of the website with its search-result texts: the homepage (Settings), the fixed
 * pages, theatres, celebrations and entertainment. Each saves to its own record, so the theatre,
 * celebration and settings forms show the same texts. Blog posts keep theirs in the blog editor.
 */
export function useSeoRows() {
  const { can } = useAuth()
  const settings = useSettings()
  const pages = usePageSeo()
  const theatres = useTheatreOptions()
  const occasions = celebrationApi.useList()
  const saveSettings = useUpdateSettings()
  const savePage = useSavePageSeo()
  const saveTheatre = useSaveTheatreSeo()
  const saveOccasion = celebrationApi.useUpdate()

  const queries = [settings, pages, theatres, occasions]
  const failed = queries.find((q) => q.error)
  const canEditContent = can(PERMISSIONS.CONTENT_EDIT)

  const build = (): SeoRow[] | undefined => {
    if (!settings.data || !pages.data || !theatres.data || !occasions.data) return undefined
    const { homeTitle, homeDescription } = settings.data.seo
    return [
      {
        group: 'pages', name: 'Home', path: '/', title: homeTitle, description: homeDescription, fallback: { title: '', description: '' }, required: true,
        canEdit: can(PERMISSIONS.SETTINGS_EDIT),
        save: ({ title, description }) => saveSettings.mutateAsync({ seo: { homeTitle: title, homeDescription: description } }),
      },
      ...SITE_PAGES.map((page): SeoRow => {
        const saved = pages.data.find((p) => p.path === page.path)
        return {
          group: 'pages', name: page.name, path: page.path, title: saved?.title ?? '', description: saved?.description ?? '',
          fallback: { title: page.title, description: page.description }, noindex: page.noindex,
          canEdit: canEditContent,
          save: (text) => savePage.mutateAsync({ path: page.path, ...text }),
        }
      }),
      ...theatres.data.map((t): SeoRow => ({
        group: 'theatres', name: t.name, path: `/theatres/${t.slug}`, title: t.seoTitle ?? '', description: t.seoDescription ?? '',
        fallback: { title: `${t.name} | BOB Talkies - Private Theatre Hyderabad`, description: t.description || t.tagline || '' },
        canEdit: can(PERMISSIONS.THEATRES_EDIT),
        save: ({ title, description }) => saveTheatre.mutateAsync({ id: t.id, seoTitle: title, seoDescription: description }),
      })),
      ...occasions.data.map((c): SeoRow => {
        const group = c.kind === 'entertainment' ? 'entertainment' : 'celebrations'
        return {
          group, name: c.label, path: `/${group}/${c.slug}`, title: c.seoTitle ?? '', description: c.seoDescription ?? '',
          fallback: { title: `Book for ${c.label} in Hyderabad | BOB Talkies`, description: c.description || c.subheading || '' },
          canEdit: canEditContent,
          save: ({ title, description }) => saveOccasion.mutateAsync({ id: c.id, seoTitle: title, seoDescription: description }),
        }
      }),
    ]
  }

  return { rows: build(), error: failed?.error, refetch: () => queries.forEach((q) => q.refetch()) }
}
