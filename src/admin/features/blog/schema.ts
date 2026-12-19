import { z } from 'zod'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import { slugify } from '@/admin/lib/utils/slugify'
import type { BlogPost, BlogPostInput, BlogStatus } from './types'

/** Form rules. Limits mirror the backend (bob-admin src/constants/blog.js, src/validators/blog.validator.js). */

const link = z
  .string()
  .trim()
  .max(600)
  .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\/\S+$/i.test(v), 'A web address (https://…) or a path starting with /')

export const blogFormSchema = z.object({
  title: z.string().trim().min(5, 'At least 5 characters').max(150),
  slug: z.string().trim().toLowerCase().max(120).refine((v) => v === '' || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), 'Use a-z, 0-9 and single dashes'),
  excerpt: z.string().trim().max(400),
  body: z.string().max(100_000),
  coverImage: link,
  coverImageAlt: z.string().trim().max(150, 'At most 150 characters'),
  coverImageTitle: z.string().trim().max(150, 'At most 150 characters'),
  category: z.string().trim().max(40),
  tags: z.array(z.string().trim().min(1).max(40)).max(12, 'At most 12 tags'),
  authorName: z.string().trim().max(80),
  /** date (yyyy-MM-dd) shown on the post; empty = the day it is published */
  publishedOn: z.string().refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Pick a date'),
  seoTitle: z.string().trim().max(SEO_TITLE_MAX, `At most ${SEO_TITLE_MAX} characters`),
  seoDescription: z.string().trim().max(SEO_DESCRIPTION_MAX, `At most ${SEO_DESCRIPTION_MAX} characters`),
  ogImage: link,
})

export type BlogFormValues = z.infer<typeof blogFormSchema>

export const BLOG_FORM_FIELDS = [...Object.keys(blogFormSchema.shape), 'publishedAt']

/** Server field -> form field. */
export const blogFieldMap = { publishedAt: 'publishedOn' }

export const suggestSlug = (title: string) => slugify(title).slice(0, 120).replace(/-+$/, '')

const toDay = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '')

export const emptyBlogForm = (): BlogFormValues => ({
  title: '', slug: '', excerpt: '', body: '', coverImage: '', coverImageAlt: '', coverImageTitle: '', category: '', tags: [], authorName: 'Team BOB Talkies',
  publishedOn: '', seoTitle: '', seoDescription: '', ogImage: '',
})

export const blogToForm = (p: BlogPost): BlogFormValues => ({
  title: p.title,
  slug: p.slug,
  excerpt: p.excerpt,
  body: p.body ?? '',
  coverImage: p.coverImage,
  coverImageAlt: p.coverImageAlt ?? '',
  coverImageTitle: p.coverImageTitle ?? '',
  category: p.category,
  tags: [...p.tags],
  authorName: p.authorName,
  publishedOn: toDay(p.publishedAt),
  seoTitle: p.seoTitle,
  seoDescription: p.seoDescription,
  ogImage: p.ogImage,
})

/**
 * Form -> API body. A picked date keeps the post's time of day when it is the same day,
 * else it is 10:00 in India; an empty date lets the server stamp it on publishing.
 */
export function formToBlogInput(v: BlogFormValues, current?: BlogPost, status?: BlogStatus): BlogPostInput {
  const { publishedOn, slug, ...rest } = v
  let publishedAt: string | null = null
  if (publishedOn) {
    publishedAt = current?.publishedAt && toDay(current.publishedAt) === publishedOn
      ? current.publishedAt
      : new Date(`${publishedOn}T10:00:00+05:30`).toISOString()
  }
  // an empty slug: a new post gets one from its title, an existing post keeps its own
  return { ...rest, ...(slug && { slug }), publishedAt, ...(status && { status }) }
}
