import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Seo } from '@/components/seo/Seo'
import { PageShell, SectionHeader } from '@/components/layout/PageShell'
import { ArrowRight, ArrowUpRight, Calendar, Clock } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useBlogPosts } from '@/features/catalog/api'
import { coverImageProps } from '@/features/catalog/blog'
import { cn } from '@/lib/utils/cn'

const EASE = [0.22, 1, 0.36, 1] as const
/** for a post without a cover picture */
const FALLBACK_COVER = '/bg.webp'
const fmt = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** Posts from Admin → Blog, newest first: the newest is featured, the rest can be filtered by category. */
export default function BlogPage() {
  const [category, setCategory] = useState('All')
  const { data: posts = [], isLoading, isError, refetch } = useBlogPosts()
  const featured = posts[0]
  const categories = ['All', ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))]
  const rest = posts.slice(1).filter((p) => category === 'All' || p.category === category)

  return (
    <>
      <Seo
        title="Blog | BOB Talkies — Private Theatre Tips & Celebration Ideas"
        description="Celebration ideas, planning guides and inspiration for birthdays, anniversaries, proposals and more from the BOB Talkies blog."
        canonical="/blog"
      />
      <PageShell className="theme-plum">
        <SectionHeader
          eyebrow="The BOB Blog"
          title="Celebration Ideas & Guides"
          subtitle="Inspiration, tips and real stories from thousands of celebrations at BOB Talkies."
          centered
        />

        {isLoading ? (
          <div aria-busy="true" aria-label="Loading articles">
            <Skeleton className="mb-12 h-[420px] w-full !rounded-[2rem]" />
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[440px] !rounded-[1.75rem]" />)}
            </div>
          </div>
        ) : isError ? (
          <ErrorState title="Could not load the articles" description="Please try again in a moment." retry={() => refetch()} />
        ) : !featured ? (
          <EmptyState title="No articles yet" description="New celebration ideas and guides are on their way." />
        ) : (
          <>
            {/* Featured post: photo + plum panel */}
            <motion.div initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
              <Link
                to={`/blog/${featured.slug}`}
                className="group mb-12 grid overflow-hidden rounded-[2rem] bg-[#1b0b3a] shadow-[0_30px_70px_rgba(42,14,79,0.3)] ring-1 ring-white/10 lg:grid-cols-[1.15fr_1fr]"
              >
                <div className="relative h-64 overflow-hidden sm:h-80 lg:h-auto lg:min-h-[420px]">
                  <img src={featured.coverImage || FALLBACK_COVER} {...coverImageProps(featured)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#1b0b3a]/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#1b0b3a]/40" />
                  <span className="absolute left-5 top-5 rounded-full bg-[linear-gradient(135deg,#f5d7a1_0%,#e0a94a_55%,#c9933a_100%)] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#4a2a00]">Featured</span>
                </div>
                <div className="relative flex flex-col justify-center p-7 text-white sm:p-10">
                  <span className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#d9126a]/25 blur-3xl" aria-hidden="true" />
                  {featured.category && <p className="relative text-[11px] font-bold uppercase tracking-[0.28em] text-[#f5d7a1]">{featured.category}</p>}
                  <h2 className="relative mt-3 font-display text-2xl font-semibold leading-tight !text-white sm:text-3xl lg:text-4xl">{featured.title}</h2>
                  <p className="relative mt-4 line-clamp-3 text-sm leading-relaxed text-white/70 sm:text-base">{featured.excerpt}</p>
                  <div className="relative mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/60">
                    <span className="flex items-center gap-1.5"><Calendar size={13} />{fmt(featured.publishedAt)}</span>
                    <span className="flex items-center gap-1.5"><Clock size={13} />{featured.readMinutes} min read</span>
                  </div>
                  <span className="relative mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] px-6 py-3 text-sm font-bold text-white shadow-[0_12px_28px_rgba(217,70,239,0.35)] transition-transform group-hover:translate-x-1">
                    Read article <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            </motion.div>

            {/* Category filter */}
            <div className="mb-8 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter articles by category">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={category === c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    'rounded-full px-4 py-2 text-sm font-semibold transition-all',
                    category === c
                      ? 'bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] text-white shadow-[0_8px_20px_rgba(50,16,95,0.3)]'
                      : 'bg-white/70 text-[#5b2535] ring-1 ring-[#f5d5e0] hover:bg-white hover:text-[#5c1535]',
                  )}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Grid */}
            {rest.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border-subtle px-4 py-12 text-center text-sm text-text-muted">No more articles in this category yet.</p>
            ) : (
              <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((post, i) => (
                  <motion.div
                    key={post.slug}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '0px 0px -40px 0px' }}
                    transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: EASE }}
                  >
                    <Link
                      to={`/blog/${post.slug}`}
                      className="group flex h-full flex-col rounded-[1.75rem] border border-[#f5d5e0] bg-white/80 p-2 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_50px_rgba(107,35,152,0.16)]"
                    >
                      {/* photo set inside the card with its own rounded corners */}
                      <div className="aspect-[4/3] overflow-hidden rounded-3xl">
                        <img src={post.coverImage || FALLBACK_COVER} {...coverImageProps(post)} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      </div>
                      <div className="flex flex-1 flex-col px-3 pb-5 pt-6">
                        <div className="flex items-center gap-6 text-[15px] text-[#6a5f7d]">
                          <span className="flex items-center gap-2"><Calendar size={16} className="text-[#a81a3a]" />{fmt(post.publishedAt)}</span>
                          <span className="flex items-center gap-2"><Clock size={16} className="text-[#a81a3a]" />{post.readMinutes} min read</span>
                        </div>
                        <hr className="my-4 border-[#f8dce4]" />
                        <h3 className="line-clamp-2 font-display text-2xl font-normal leading-snug text-[#3d0a24]">{post.title}</h3>
                        <p className="mt-3 line-clamp-3 flex-1 text-base leading-8 text-[#5b2535]">{post.excerpt}</p>
                        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-[#3d0a24]">
                          Read more <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}
          </>
        )}
      </PageShell>
    </>
  )
}
