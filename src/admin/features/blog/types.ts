import type { UserRef } from '@/admin/types/api'

/** Blog posts from bob-admin (src/models/blogPost.model.js). */

export type BlogStatus = 'draft' | 'published'

export interface BlogPost {
  id: string
  title: string
  slug: string
  /** slugs the post had before; /blog/<old> still opens it */
  previousSlugs: string[]
  excerpt: string
  /** Markdown (missing in list replies) */
  body?: string
  coverImage: string
  /** the cover picture's alt text ('' = the post title) and title (tooltip) */
  coverImageAlt: string
  coverImageTitle: string
  category: string
  tags: string[]
  authorName: string
  readMinutes: number
  status: BlogStatus
  publishedAt: string | null
  seoTitle: string
  seoDescription: string
  ogImage: string
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type BlogPostInput = Partial<Pick<BlogPost,
  'title' | 'slug' | 'excerpt' | 'body' | 'coverImage' | 'coverImageAlt' | 'coverImageTitle' | 'category' | 'tags' | 'authorName' | 'status' | 'publishedAt' | 'seoTitle' | 'seoDescription' | 'ogImage'
>>

export interface BlogListParams {
  page: number
  limit: number
  sort: string
  search?: string
  status?: BlogStatus
}

export interface BlogStats {
  total: number
  byStatus: Record<BlogStatus, number>
}
