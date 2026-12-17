import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, Newspaper, Plus } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Badge, Button, Card, EmptyState, ErrorState, Pagination, SearchInput, Select, Skeleton } from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SEARCH, PILL_SELECT } from '@/admin/components/ui/pillStyles'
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

const SORT_OPTIONS = [
  { value: '-updatedAt', label: 'Recently updated' },
  { value: 'updatedAt', label: 'Least recently updated' },
  { value: '-publishedAt', label: 'Newest date' },
  { value: 'publishedAt', label: 'Oldest date' },
  { value: 'title', label: 'Title A–Z' },
  { value: '-title', label: 'Title Z–A' },
]

/** One post as its own card. Click opens it for editing; the arrow opens it on the website (only when live). */
function PostCard({ p, onOpen }: { p: BlogPost; onOpen: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen() } }}
      className="focus-ring group flex cursor-pointer flex-col overflow-hidden rounded-[28px] bg-white text-left shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_40px_-24px_rgba(15,23,42,0.25)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(15,23,42,0.35)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {p.coverImage
          ? <img src={p.coverImage} alt="" loading="lazy" className="h-full w-full object-cover object-[center_20%] transition-transform duration-300 group-hover:scale-[1.03]" />
          : <span className="flex h-full items-center justify-center text-slate-300"><Newspaper className="h-8 w-8" /></span>}
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <StatusBadge post={p} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        {p.category && <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-violet-600">{p.category}</p>}
        <h2 className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight text-slate-900">{p.title}</h2>
        <p className="mt-1.5 truncate font-mono text-xs text-slate-400">/blog/{p.slug}</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-400 [margin-top:1.25rem]">
          <div className="min-w-0">
            <p>Date <span className="font-medium text-slate-600">{p.publishedAt ? formatDate(p.publishedAt) : '—'}</span></p>
            <p className="mt-0.5">Updated <span className="font-medium text-slate-600">{formatDate(p.updatedAt)}</span></p>
          </div>
          {isLive(p) && (
            <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label={`View ${p.title} on the website`} className="focus-ring inline-flex shrink-0 rounded-full bg-slate-50 p-2.5 text-slate-500 transition-colors hover:bg-violet-50 hover:text-violet-700">
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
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
        actions={<Can permission={PERMISSIONS.BLOG_EDIT}><Link to="/blog/new"><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />}>New post</Button></Link></Can>}
      />

      <Card className="border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-3 px-1 pb-1">
          <div role="tablist" aria-label="Status" className="flex w-fit max-w-full flex-wrap gap-1 rounded-full bg-slate-100/80 p-1">
            {tabs.map((t) => (
              <button
                key={t.value || 'all'}
                type="button"
                role="tab"
                aria-selected={filters.status === t.value}
                onClick={() => setFilters({ status: t.value })}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-all',
                  filters.status === t.value ? 'bg-white text-violet-700 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)]' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                {t.label}
                {t.count !== undefined && <span className="text-xs text-slate-400">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <SearchInput className={PILL_SEARCH} value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search title, category or tag" />
          <div className="w-52"><Select className={PILL_SELECT} aria-label="Sort by" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value })} options={SORT_OPTIONS} /></div>
        </div>

        <div className="mt-6">
          {query.error ? (
            <ErrorState error={query.error} retry={() => query.refetch()} />
          ) : query.isLoading || query.isPlaceholderData ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-72 rounded-[28px]" />)}</div>
          ) : !query.data?.posts.length ? (
            filters.search || filters.status
              ? <EmptyState title="No posts match" action={<Button variant="secondary" onClick={resetFilters}>Show all</Button>} />
              : <EmptyState icon={<Newspaper className="h-5 w-5" />} title="No posts yet" description="Write the first article, or run npm run seed:content in bob-admin." action={<Can permission={PERMISSIONS.BLOG_EDIT}><Link to="/blog/new"><Button>New post</Button></Link></Can>} />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {query.data.posts.map((p) => <PostCard key={p.id} p={p} onOpen={() => navigate(`/blog/${p.id}`)} />)}
            </div>
          )}
        </div>
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>
    </>
  )
}
