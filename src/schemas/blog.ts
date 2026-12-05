/*
 * Blog posts managed in Admin → Blog (bob-admin GET /public/blog and /public/blog/:slug).
 */

/** A post on the blog list (no body). Every field is always present; empty strings when not set. */
export interface BlogPostSummary {
  slug: string
  title: string
  excerpt: string
  coverImage: string
  category: string
  tags: string[]
  authorName: string
  readMinutes: number
  /** ISO date-time */
  publishedAt: string
  updatedAt: string
  /** search-result title / description and share image; '' = made from the post */
  seoTitle: string
  seoDescription: string
  ogImage: string
}

/** A post with its body, in Markdown. */
export interface BlogPost extends BlogPostSummary {
  body: string
}
