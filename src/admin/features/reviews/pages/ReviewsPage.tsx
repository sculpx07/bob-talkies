import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, MessageSquareQuote, MoreHorizontal, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Menu, Pagination, SearchInput, Select, Skeleton, Stars, useToast,
  type MenuItem,
} from '@/admin/components/ui'
import { SoftStatCard as StatCard } from '@/admin/components/ui/SoftStatCard'
import { PILL_BUTTON, PILL_SEARCH, PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { useSettings } from '@/admin/features/settings/api'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate } from '@/admin/lib/utils/date'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useDeleteReview, useReviewStats, useReviews, useSetReviewPublished } from '../api'
import { RATING_OPTIONS, SOURCE_LABELS, SOURCE_OPTIONS } from '../constants'
import { ReviewFormModal } from '../components/ReviewFormModal'
import type { Review, ReviewSource } from '../types'
import { Can } from '@/admin/auth/guards'

const STATUS_OPTIONS = [{ value: 'true', label: 'Published' }, { value: 'false', label: 'Hidden' }]

const SORT_OPTIONS = [
  { value: 'sortOrder', label: 'Default order' },
  { value: '-date', label: 'Newest first' },
  { value: 'date', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
]

/** One review as its own card. Click opens it for editing; the menu keeps Edit / Hide / Delete. */
function ReviewCard({ r, actions, onOpen }: { r: Review; actions: MenuItem[]; onOpen: () => void }) {
  const where = [r.occasion, r.theatre?.name].filter(Boolean).join(' · ')
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen() } }}
      className={cn(
        'focus-ring group flex cursor-pointer flex-col rounded-[28px] bg-white p-6 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_40px_-24px_rgba(15,23,42,0.25)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(15,23,42,0.35)]',
        !r.isPublished && 'bg-slate-50/60',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-violet-200 text-sm font-semibold text-violet-700">{r.name.trim().charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-tight text-slate-900">{r.name}</p>
            <Stars value={r.rating} className="mt-0.5" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {r.isPublished
            ? <Badge tone="success" dot className="px-3 py-1 font-semibold ring-0">Published</Badge>
            : <Badge dot className="px-3 py-1 font-semibold ring-0">Hidden</Badge>}
          <Menu items={actions} trigger={<IconButton label={`Actions for ${r.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>} />
        </div>
      </div>
      <p className="mt-4 line-clamp-4 flex-1 text-[13.5px] leading-6 text-slate-600">“{r.text}”</p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
        <span className="min-w-0 truncate rounded-full bg-slate-100/80 px-3 py-1 font-medium text-slate-600">{where || '—'}</span>
        <span className="whitespace-nowrap">{formatDate(r.date)} · {SOURCE_LABELS[r.source]}</span>
      </div>
    </div>
  )
}

/** Testimonials for the website's Reviews page. */
export default function ReviewsPage() {
  const toast = useToast()
  const { can } = useAuth()
  const stats = useReviewStats()
  const settings = useSettings()
  const setPublished = useSetReviewPublished()
  const remove = useDeleteReview()
  const [editing, setEditing] = useState<Review | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Review | null>(null)

  const [f, setFilters, reset] = useUrlFilters({ page: 1, search: '', rating: '', status: '', source: '', sort: 'sortOrder' })
  const query = useReviews({
    page: f.page,
    limit: 20,
    sort: f.sort,
    search: f.search || undefined,
    rating: f.rating ? Number(f.rating) : undefined,
    isPublished: f.status ? f.status === 'true' : undefined,
    source: (f.source || undefined) as ReviewSource | undefined,
  })
  const hasFilters = Boolean(f.search || f.rating || f.status || f.source)
  const summary = settings.data?.reviews

  const togglePublished = (r: Review) =>
    setPublished.mutate({ id: r.id, isPublished: !r.isPublished }, {
      onSuccess: () => toast.success(r.isPublished ? 'Review hidden from the website' : 'Review published'),
      onError: (err) => toast.error(errorMessage(err)),
    })

  const actions = (r: Review): MenuItem[] => [
    { label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(r) },
    { label: r.isPublished ? 'Hide from website' : 'Publish', icon: r.isPublished ? <EyeOff /> : <Eye />, onSelect: () => togglePublished(r) },
    ...(can(PERMISSIONS.REVIEWS_DELETE) ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => setDeleting(r) }] : []),
  ]

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Customer testimonials on the website's Reviews page."
        actions={<Can permission={PERMISSIONS.REVIEWS_CREATE}><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add review</Button></Can>}
      />

      <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard label="Published" value={stats.data?.published ?? 0} icon={<Eye />} tone="success" loading={stats.isLoading} hint={`${stats.data?.hidden ?? 0} hidden`} />
        <StatCard label="Average of published" value={stats.data?.averageRating ? stats.data.averageRating.toFixed(1) : '—'} icon={<Star />} tone="warning" loading={stats.isLoading} />
        <StatCard
          label="Rating shown on the website"
          value={summary ? `${summary.googleRating.toFixed(1)} · ${summary.googleReviewCount.toLocaleString('en-IN')}` : '—'}
          icon={<MessageSquareQuote />}
          tone="brand"
          loading={settings.isLoading}
          hint={<>Your Google rating and review count. <Link to="/settings" className="font-medium text-violet-700 hover:underline">Change in Settings</Link></>}
        />
      </div>

      <Card className="border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-3 px-1 pb-1">
          <SearchInput className={`${PILL_SEARCH} sm:!w-56`} value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name, text or occasion" />
          <div className="w-36"><Select className={PILL_SELECT} aria-label="Rating" value={f.rating} onChange={(e) => setFilters({ rating: e.target.value })} placeholder="Any rating" options={RATING_OPTIONS} /></div>
          <div className="w-36"><Select className={PILL_SELECT} aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
          <div className="w-36"><Select className={PILL_SELECT} aria-label="Source" value={f.source} onChange={(e) => setFilters({ source: e.target.value })} placeholder="Any source" options={SOURCE_OPTIONS} /></div>
          <div className="w-44"><Select className={PILL_SELECT} aria-label="Sort by" value={f.sort} onChange={(e) => setFilters({ sort: e.target.value })} options={SORT_OPTIONS} /></div>
          {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        <div className="mt-6">
        {query.error ? (
          <ErrorState error={query.error} retry={() => query.refetch()} />
        ) : query.isLoading || query.isPlaceholderData ? (
          <div className="grid gap-6 md:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-52 rounded-[28px]" />)}</div>
        ) : !query.data?.reviews.length ? (
          <EmptyState icon={<MessageSquareQuote className="h-5 w-5" />} title={hasFilters ? 'No reviews match' : 'No reviews yet'} action={hasFilters ? <Button variant="secondary" onClick={reset}>Clear filters</Button> : undefined} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {query.data.reviews.map((r) => <ReviewCard key={r.id} r={r} actions={actions(r)} onOpen={() => setEditing(r)} />)}
          </div>
        )}
        </div>
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>

      <ReviewFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} review={editing && editing !== 'new' ? editing : undefined} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this review?"
        description={deleting ? `${deleting.name} · ${deleting.rating} stars` : undefined}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, {
          onSuccess: () => { toast.success('Review deleted'); setDeleting(null) },
          onError: (err) => toast.error(errorMessage(err)),
        })}
      >
        <p className="text-sm text-slate-600">To take it off the website but keep it, hide it instead.</p>
      </ConfirmDialog>
    </>
  )
}
