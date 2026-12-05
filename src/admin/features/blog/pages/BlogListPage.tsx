import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, Newspaper, Plus } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Badge, Button, Card, DataTable, EmptyState, Pagination, SearchInput, type Column } from '@/admin/components/ui'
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

  const columns: Column<BlogPost>[] = [
    {
      key: 'title',
      header: 'Post',
      sortable: true,
      cell: (p) => (
        <div className="flex min-w-0 items-center gap-3">
          {p.coverImage
            ? <img src={p.coverImage} alt="" className="h-10 w-14 shrink-0 rounded-md border border-slate-200 object-cover" />
            : <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-400"><Newspaper className="h-4 w-4" /></span>}
          <div className="min-w-0">
            <p className="max-w-md truncate font-medium text-slate-900">{p.title}</p>
            <p className="max-w-md truncate font-mono text-xs text-slate-500">/blog/{p.slug}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', hideOnMobile: true, cell: (p) => (p.category ? <Badge tone="neutral">{p.category}</Badge> : <span className="text-slate-400">—</span>) },
    { key: 'status', header: 'Status', cell: (p) => <StatusBadge post={p} /> },
    { key: 'publishedAt', header: 'Date', sortable: true, hideOnMobile: true, cell: (p) => <span className="whitespace-nowrap text-xs">{p.publishedAt ? formatDate(p.publishedAt) : '—'}</span> },
    { key: 'updatedAt', header: 'Updated', sortable: true, hideOnMobile: true, cell: (p) => <span className="whitespace-nowrap text-xs">{formatDate(p.updatedAt)}</span> },
    {
      key: 'view',
      header: <span className="sr-only">View on website</span>,
      align: 'right',
      className: 'w-12',
      cell: (p) => isLive(p) && (
        <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label={`View ${p.title} on the website`} className="inline-flex rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
          <ExternalLink className="h-4 w-4" />
        </a>
      ),
    },
  ]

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

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1">
            {tabs.map((t) => (
              <button
                key={t.value || 'all'}
                type="button"
                role="tab"
                aria-selected={filters.status === t.value}
                onClick={() => setFilters({ status: t.value })}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium',
                  filters.status === t.value ? 'bg-violet-50 text-violet-700' : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                {t.label}
                {t.count !== undefined && <span className="text-xs text-slate-400">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <SearchInput value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search title, category or tag" />
        </div>

        <DataTable
          columns={columns}
          rows={query.data?.posts}
          rowKey={(p) => p.id}
          loading={query.isLoading || query.isPlaceholderData}
          error={query.error}
          onRetry={() => query.refetch()}
          sort={filters.sort}
          onSortChange={(sort) => setFilters({ sort })}
          onRowClick={(p) => navigate(`/blog/${p.id}`)}
          empty={
            filters.search || filters.status
              ? <EmptyState title="No posts match" action={<Button variant="secondary" onClick={resetFilters}>Show all</Button>} />
              : <EmptyState icon={<Newspaper className="h-5 w-5" />} title="No posts yet" description="Write the first article, or run npm run seed:content in bob-admin." action={<Can permission={PERMISSIONS.BLOG_EDIT}><Link to="/blog/new"><Button>New post</Button></Link></Can>} />
          }
        />
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>
    </>
  )
}
