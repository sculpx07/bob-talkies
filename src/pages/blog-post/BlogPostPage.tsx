import { useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Seo } from '@/components/seo/Seo'
import { PageShell } from '@/components/layout/PageShell'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/EmptyState'
import { useBlogPost, useBlogPosts } from '@/features/catalog/api'
import { coverImageProps } from '@/features/catalog/blog'
import { ApiError } from '@/lib/api/client'
import { config } from '@/lib/config'
import { Markdown, type MarkdownClasses } from '@/lib/markdown'
import { markdownToText } from '@/lib/markdownParse'
import { Calendar, Clock, ArrowLeft, Share2 } from 'lucide-react'

/** The article's look (same as before posts came from Admin → Blog). */
const ARTICLE: MarkdownClasses = {
  h2: 'font-display text-xl text-text-primary mt-10 mb-4',
  h3: 'font-display text-lg text-text-primary mt-8 mb-3',
  h4: 'font-semibold text-text-primary mt-6 mb-2',
  p: 'mb-4',
  ul: 'list-disc list-inside space-y-1.5',
  ol: 'list-decimal list-inside space-y-1.5',
  quote: 'border-l-2 border-gold-500/60 pl-4 italic text-text-primary',
  hr: 'border-border-subtle my-8',
  link: 'text-gold-400 hover:underline',
  img: 'my-6 w-full rounded-card object-cover',
  code: 'rounded bg-white/10 px-1.5 py-0.5 text-[0.9em]',
  strong: 'font-semibold text-text-primary',
}

const isNotFound = (err: unknown) => err instanceof ApiError && err.status === 404

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { data: post, isLoading, isError, error, refetch } = useBlogPost(slug)
  const { data: posts = [] } = useBlogPosts()

  // an old link (the post's slug was changed in the admin): move to the current address
  const currentSlug = post?.slug
  useEffect(() => {
    if (currentSlug && slug && currentSlug !== slug.toLowerCase()) navigate(`/blog/${currentSlug}`, { replace: true })
  }, [currentSlug, slug, navigate])

  if (isLoading) {
    return (
      <PageShell className="theme-plum">
        <div className="max-w-3xl mx-auto space-y-4" aria-busy="true" aria-label="Loading article">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-10 w-5/6" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-64 md:h-96 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
        </div>
      </PageShell>
    )
  }

  if (isError && !isNotFound(error)) {
    return (
      <PageShell className="theme-plum">
        <ErrorState title="Could not load this article" description="Please try again in a moment." retry={() => refetch()} />
      </PageShell>
    )
  }

  if (!post) {
    return (
      <>
        <Seo title="Post Not Found | BOB Talkies Blog" description="This blog post could not be found." noindex />
        <PageShell className="theme-plum">
          <div className="max-w-2xl mx-auto text-center py-24">
            <p className="text-text-muted mb-6">This post doesn't exist or may have been moved.</p>
            <Button asChild>
              <Link to="/blog">Back to Blog</Link>
            </Button>
          </div>
        </PageShell>
      </>
    )
  }

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: post!.title, url: window.location.href }).catch(() => {})
    } else {
      navigator.clipboard.writeText(window.location.href).catch(() => {})
    }
  }

  const related = posts.filter((p) => p.slug !== post.slug && p.category === post.category).slice(0, 2)
  const description = post.seoDescription || post.excerpt || markdownToText(post.body).slice(0, 160)
  const image = post.ogImage || post.coverImage
  const absolute = (url: string) => (url.startsWith('/') ? `${config.siteUrl}${url}` : url)
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    ...(image && { image: [absolute(image)] }),
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Organization', name: post.authorName || 'BOB Talkies' },
    publisher: { '@type': 'Organization', name: 'BOB Talkies', logo: { '@type': 'ImageObject', url: `${config.siteUrl}/logo.png` } },
    mainEntityOfPage: `${config.siteUrl}/blog/${post.slug}`,
  }

  return (
    <>
      <Seo
        title={post.seoTitle || `${post.title} | BOB Talkies Blog`}
        description={description}
        canonical={`/blog/${post.slug}`}
        ogImage={image ? absolute(image) : undefined}
        ogImageAlt={image ? coverImageProps(post).alt : undefined}
        ogType="article"
      />
      <Helmet>
        {/* "<" escaped so text in a post can never close the script tag */}
        <script type="application/ld+json">{JSON.stringify(articleJsonLd).replace(/</g, '\\u003c')}</script>
      </Helmet>
      <PageShell className="theme-plum">
        <div className="max-w-3xl mx-auto">
          {/* Back link */}
          <Link to="/blog" className="inline-flex items-center gap-2 text-text-muted hover:text-gold-400 text-sm mb-8 transition-colors">
            <ArrowLeft size={14} /> Back to Blog
          </Link>

          {/* Header */}
          {post.category && <Badge variant="gold" className="mb-4">{post.category}</Badge>}
          <h1 className="font-display text-3xl md:text-4xl text-text-primary leading-tight mb-4">{post.title}</h1>
          {post.excerpt && <p className="text-text-secondary text-lg mb-6">{post.excerpt}</p>}

          <div className="flex items-center justify-between mb-8 pb-6 border-b border-border-subtle">
            <div className="flex flex-wrap items-center gap-4 text-sm text-text-muted">
              <span className="flex items-center gap-1.5"><Calendar size={13} />
                {new Date(post.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
              <span className="flex items-center gap-1.5"><Clock size={13} />{post.readMinutes} min read</span>
              {post.authorName && <span>By {post.authorName}</span>}
            </div>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 text-text-muted hover:text-gold-400 transition-colors text-sm"
              aria-label="Share this article"
            >
              <Share2 size={14} /> Share
            </button>
          </div>

          {/* Cover image */}
          {post.coverImage && (
            <img
              src={post.coverImage.replace('w=800', 'w=1200')}
              {...coverImageProps(post)}
              className="w-full h-64 md:h-96 object-cover rounded-card mb-10"
            />
          )}

          {/* Content */}
          <Markdown source={post.body} classes={ARTICLE} className="prose prose-invert prose-sm max-w-none text-text-secondary leading-relaxed space-y-5" />

          {/* CTA */}
          <div className="mt-14 p-8 bg-bg-surface border border-gold-500/30 rounded-card text-center">
            <h3 className="font-display text-xl text-text-primary mb-2">Ready to Create Your Own Memory?</h3>
            <p className="text-text-secondary text-sm mb-5">Book a private theatre and let our team handle every detail.</p>
            <Button asChild size="lg">
              <Link to="/book">Book a Theatre</Link>
            </Button>
          </div>

          {/* Related posts */}
          {related.length > 0 && (
            <div className="mt-16">
              <h3 className="font-display text-xl text-text-primary mb-6">More {post.category} Ideas</h3>
              <div className="grid sm:grid-cols-2 gap-6">
                {related.map((p) => (
                  <Link key={p.slug} to={`/blog/${p.slug}`} className="group flex gap-4 bg-bg-surface border border-border-subtle rounded-card p-4 hover:border-gold-500/40 transition-all">
                    {p.coverImage && <img src={p.coverImage} {...coverImageProps(p)} className="w-20 h-20 object-cover rounded-lg shrink-0" loading="lazy" />}
                    <div>
                      <h4 className="text-sm font-medium text-text-primary group-hover:text-gold-400 transition-colors line-clamp-2 mb-1">{p.title}</h4>
                      <span className="text-xs text-text-muted">{p.readMinutes} min read</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </PageShell>
    </>
  )
}
