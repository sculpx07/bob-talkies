import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, MessageSquareQuote, MoreHorizontal, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Skeleton, Menu, Pagination, SearchInput, Select, StatCard, Stars, useToast,
  type MenuItem,
} from '@/admin/components/ui'
import { useSettings } from '@/admin/features/settings/api'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate } from '@/admin/lib/utils/date'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useDeleteReview, useReviewStats, useReviews, useSetReviewPublished } from '../api'
import { RATING_OPTIONS, SOURCE_LABELS, SOURCE_OPTIONS } from '../constants'
import { ReviewFormModal } from '../components/ReviewFormModal'
import type { Review, ReviewSource } from '../types'
import { Can } from '@/admin/auth/guards'

const STATUS_OPTIONS = [{ value: 'true', label: 'Published' }, { value: 'false', label: 'Hidden' }]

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
        actions={<Can permission={PERMISSIONS.REVIEWS_CREATE}><Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add review</Button></Can>}
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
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

      <div>
        <div className="flex flex-wrap items-center gap-3 pb-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name, text or occasion" />
          <div className="w-36"><Select aria-label="Rating" value={f.rating} onChange={(e) => setFilters({ rating: e.target.value })} placeholder="Any rating" options={RATING_OPTIONS} /></div>
          <div className="w-36"><Select aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
          <div className="w-36"><Select aria-label="Source" value={f.source} onChange={(e) => setFilters({ source: e.target.value })} placeholder="Any source" options={SOURCE_OPTIONS} /></div>
          {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        {query.error ? (
          <ErrorState error={query.error} retry={() => query.refetch()} />
        ) : query.isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-52 rounded-[32px]" />)}</div>
        ) : !query.data?.reviews.length ? (
          <EmptyState icon={<MessageSquareQuote className="h-5 w-5" />} title={hasFilters ? 'No reviews match' : 'No reviews yet'} action={hasFilters ? <Button variant="secondary" onClick={reset}>Clear filters</Button> : undefined} />
        ) : (
          <div className={`grid gap-5 md:grid-cols-2 xl:grid-cols-3 ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
            {query.data.reviews.map((r) => (
              <article
                key={r.id}
                onClick={() => setEditing(r)}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[32px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_18px_40px_-26px_rgba(79,70,229,0.4)] transition-transform hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(79,70,229,0.55)] dark:bg-[#12172a] dark:shadow-none dark:hover:bg-[#161c33]"
              >
                <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-6 select-none font-display text-[9rem] font-extrabold leading-none text-violet-100 dark:text-violet-500/10">&rdquo;</span>
                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#7c3aed,#ec4899)] font-display text-lg font-bold text-white shadow-[0_0_0_5px_rgba(124,58,237,0.12)]">{r.name.trim().charAt(0).toUpperCase()}</span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-bold text-slate-900 dark:text-white">{r.name}</p>
                      <Stars value={r.rating} />
                    </div>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Menu items={actions(r)} trigger={<IconButton label={`Actions for ${r.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>} />
                  </div>
                </div>
                <p className="relative mt-4 line-clamp-4 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{r.text}</p>
                <div className="relative mt-5 flex flex-wrap items-center gap-2 text-xs">
                  {r.occasion && <span className="rounded-full bg-violet-50 px-3 py-1 font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-200">{r.occasion}</span>}
                  {r.theatre && <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">{r.theatre.name}</span>}
                  <span className="ml-auto text-slate-500 dark:text-slate-400">{formatDate(r.date)} · {SOURCE_LABELS[r.source]}</span>
                </div>
                <div className="relative mt-4">
                  {r.isPublished ? <Badge tone="success" dot>Published</Badge> : <Badge dot>Hidden</Badge>}
                </div>
              </article>
            ))}
          </div>
        )}
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </div>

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
