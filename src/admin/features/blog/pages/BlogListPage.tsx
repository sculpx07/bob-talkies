import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, ExternalLink, Newspaper, Plus } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Badge, Button, Card, EmptyState, ErrorState, Pagination, SearchInput, Select, Skeleton } from '@/admin/components/ui'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate } from '@/admin/lib/utils/date'
import { useBlogPosts, useBlogStats } from '../api'
import type { BlogPost, BlogStatus } from '../types'

/** Published and not scheduled for later. */
const isLive = (p: BlogPost) => p.status === 'published' && Boolean(p.publishedAt) && new Date(p.publishedAt!) <= new Date()

function StatusBadge({ post }: { post: BlogPost }) {
  if (post.status === 'draft') return <Badge tone="neutral" dot>Draft</Badge>
  if (!isLive(post)) return <Badge tone="warning" dot>Scheduled</Badge>
  return <Badge tone="success" dot>Published</Badge>
}

/** Admin → Blog: every post, drafts included. */
export default function BlogListPage() {
  const navigate = useNavigate()
  const [filters, setFilters, resetFilters] = useUrlFilters({ page: 1, search: '', status: '', sort: '-updatedAt' })
  const stats = useBlogStats()
  const query = useBlogPosts({
    page: filters.page,
    limit: 25,
    sort: filters.sort,
    search: filters.search || undefined,
    status: (filters.status || undefined) as BlogStatus | undefined,
  })

  const counts = stats.data?.byStatus
  const tabs: Array<{ value: string; label: string; count?: number }> = [
    { value: '', label: 'All', count: stats.data?.total },
    { value: 'published', label: 'Published', count: counts?.published },
    { value: 'draft', label: 'Drafts', count: counts?.draft },
  ]

  return (
    <>
      <PageHeader
        title="Blog"
        description="Articles on the website at /blog. Drafts are only visible here."
        actions={<Can permission={PERMISSIONS.BLOG_EDIT}><Link to="/blog/new"><Button leftIcon={<Plus className="h-4 w-4" />}>New post</Button></Link></Can>}
      />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Status" className="inline-flex gap-1 rounded-full bg-white p-1.5 shadow-[0_1px_2px_rgba(20,19,24,0.04)] ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-0">
            {tabs.map((t) => (
              <button
                key={t.value || 'all'}
                type="button"
                role="tab"
                aria-selected={filters.status === t.value}
                onClick={() => setFilters({ status: t.value })}
                className={cn(
                  'focus-ring inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                  filters.status === t.value ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/25 dark:text-white' : 'text-slate-600 hover:text-violet-700 dark:text-slate-300',
                )}
              >
                {t.label}
                {t.count !== undefined && <span className="text-xs tabular-nums text-slate-400">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <Select
            aria-label="Sort"
            className="w-44"
            value={filters.sort}
            onChange={(e) => setFilters({ sort: e.target.value })}
            options={[
              { value: '-updatedAt', label: 'Recently updated' },
              { value: '-publishedAt', label: 'Newest date' },
              { value: 'publishedAt', label: 'Oldest date' },
              { value: 'title', label: 'Title A–Z' },
            ]}
          />
          <SearchInput value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search title, category or tag" />
        </div>

        {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-72 rounded-[24px]" />)}</div>
        ) : !query.data?.posts.length ? (
          filters.search || filters.status
            ? <EmptyState title="No posts match" action={<Button variant="secondary" onClick={resetFilters}>Show all</Button>} />
            : <EmptyState icon={<Newspaper className="h-5 w-5" />} title="No posts yet" description="Write the first article, or run npm run seed:content in bob-admin." action={<Can permission={PERMISSIONS.BLOG_EDIT}><Link to="/blog/new"><Button>New post</Button></Link></Can>} />
        ) : (
          <div className={cn('grid gap-5 sm:grid-cols-2 xl:grid-cols-3', query.isPlaceholderData && 'opacity-60')}>
            {query.data.posts.map((p) => (
              <article
                key={p.id}
                onClick={() => navigate(`/blog/${p.id}`)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-[24px] bg-white p-2.5 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-transform hover:-translate-y-0.5 dark:bg-[#12172a] dark:shadow-none"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-zinc-100 dark:bg-white/[0.06]">
                  {p.coverImage
                    ? <img src={p.coverImage} alt="" loading="lazy" className="h-full w-full object-cover object-[50%_18%] transition-transform duration-500 group-hover:scale-105" />
                    : <span className="flex h-full w-full items-center justify-center text-slate-300"><Newspaper className="h-8 w-8" /></span>}
                  <span className="absolute left-3 top-3"><StatusBadge post={p} /></span>
                  {isLive(p) && (
                    <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label={`View ${p.title} on the website`} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm backdrop-blur hover:text-violet-700">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 px-2.5 pb-2.5 pt-4">
                  {p.category && <span className="w-fit rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">{p.category}</span>}
                  <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-800 dark:text-white">{p.title}</h3>
                  <p className="truncate font-mono text-xs text-slate-400">/blog/{p.slug}</p>
                  <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{p.publishedAt ? formatDate(p.publishedAt) : 'Not published'}</span>
                    <span>Updated {formatDate(p.updatedAt)}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </div>
    </>
  )
}
