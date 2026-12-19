import type { BlogPostSummary } from '@/schemas/blog'

/** The cover picture's alt text and title (Admin → Blog); the alt falls back to the post title. */
export const coverImageProps = (p: Pick<BlogPostSummary, 'title' | 'coverImageAlt' | 'coverImageTitle'>) => ({
  alt: p.coverImageAlt || p.title,
  title: p.coverImageTitle || undefined,
})
