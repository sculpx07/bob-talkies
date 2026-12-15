import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, FlaskConical, MoreHorizontal, Pencil, Plus, TicketPercent } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Button, EmptyState, ErrorState, FILTER_LOOK, IconButton, Menu, Pagination, SearchInput, Skeleton, SortPills, Switch, useToast,
} from '@/admin/components/ui'
import { useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { useOfferStats, useOffers, useSetOfferActive } from '../api'
import { OfferPreviewModal } from '../components/OfferPreviewModal'
import type { Offer, OfferStatus } from '../types'
import { OFFER_STATUS_BADGE, OFFER_STATUS_ORDER, formatDiscount, formatUsage, offerRules } from '../utils'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'

export default function OffersListPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [filters, setFilters, resetFilters] = useUrlFilters({ page: 1, search: '', status: '', sort: 'sortOrder' })
  const stats = useOfferStats()
  const setActive = useSetOfferActive()
  const preview = useDisclosureWith<string>()

  const query = useOffers({
    page: filters.page,
    limit: 25,
    sort: filters.sort,
    search: filters.search || undefined,
    status: (filters.status || undefined) as OfferStatus | undefined,
  })

  const LOOK: Record<OfferStatus, { stub: string; amount: string; pill: string; dot: string }> = {
    active: { stub: 'from-emerald-50 to-emerald-100/60 dark:from-emerald-500/10 dark:to-emerald-500/5', amount: 'text-emerald-600 dark:text-emerald-300', pill: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200', dot: 'bg-emerald-500' },
    scheduled: { stub: 'from-sky-50 to-sky-100/60 dark:from-sky-500/10 dark:to-sky-500/5', amount: 'text-sky-600 dark:text-sky-300', pill: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200', dot: 'bg-sky-500' },
    exhausted: { stub: 'from-amber-50 to-amber-100/60 dark:from-amber-500/10 dark:to-amber-500/5', amount: 'text-amber-600 dark:text-amber-300', pill: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200', dot: 'bg-amber-500' },
    expired: { stub: 'from-zinc-100 to-zinc-100/60 dark:from-white/[0.06] dark:to-white/[0.03]', amount: 'text-slate-500 dark:text-slate-300', pill: 'bg-zinc-100 text-slate-600 dark:bg-white/10 dark:text-slate-300', dot: 'bg-slate-400' },
    inactive: { stub: 'from-zinc-100 to-zinc-100/60 dark:from-white/[0.06] dark:to-white/[0.03]', amount: 'text-slate-500 dark:text-slate-300', pill: 'bg-zinc-100 text-slate-600 dark:bg-white/10 dark:text-slate-300', dot: 'bg-slate-400' },
  }

  const renderOffer = (o: Offer) => {
    const look = LOOK[o.status]
    const flat = o.discountType === 'flat'
    return (
      <div
        key={o.id}
        role="link"
        tabIndex={0}
        onClick={() => navigate(`/offers/${o.id}`)}
        onKeyDown={(e) => e.key === 'Enter' && navigate(`/offers/${o.id}`)}
        className={cn('focus-ring group relative flex h-full min-h-[11.5rem] cursor-pointer overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-transform hover:-translate-y-0.5 dark:bg-[#12172a] dark:shadow-none', (o.status === 'expired' || o.status === 'inactive') && 'opacity-80')}
      >
        <div className={cn('flex w-36 shrink-0 flex-col items-center justify-center bg-gradient-to-br px-3 py-6 text-center', look.stub)}>
          <p className={cn('text-4xl font-extrabold leading-none tracking-tight tabular-nums', look.amount)}>
            {flat ? formatPaise(o.discountValue) : `${o.discountValue}%`}
          </p>
          <p className={cn('mt-1.5 text-xs font-bold uppercase tracking-[0.25em]', look.amount)}>off</p>
          {!flat && o.maxDiscountPaise !== null && <p className="mt-2 text-[11px] text-slate-500">up to {formatPaise(o.maxDiscountPaise)}</p>}
        </div>
        {/* the tear line between the amount and the details, with its two notches */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-4 left-36 border-l-2 border-dashed border-zinc-200 dark:border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -top-2.5 left-36 h-5 w-5 -translate-x-[calc(50%-1px)] rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-2.5 left-36 h-5 w-5 -translate-x-[calc(50%-1px)] rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
        <div className="flex min-w-0 flex-1 flex-col p-5 pl-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-block rounded-full border border-dashed border-violet-300 bg-violet-50 px-3 py-0.5 font-mono text-sm font-bold tracking-wider text-violet-700 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200">{o.code}</span>
              <p className="mt-2 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{o.title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
              <Switch
                checked={o.isActive}
                disabled={setActive.isPending && setActive.variables?.id === o.id}
                onChange={(isActive) => setActive.mutate({ id: o.id, isActive }, {
                  onSuccess: (r) => toast.success(`${r.code} switched ${r.isActive ? 'on' : 'off'}`),
                  onError: (err) => toast.error('Could not change it', errorMessage(err)),
                })}
              />
              <Menu
                trigger={<IconButton label={`Actions for ${o.code}`} onClick={(e) => e.stopPropagation()}><MoreHorizontal className="h-4 w-4" /></IconButton>}
                items={[
                  { label: 'Edit', icon: <Pencil />, onSelect: () => navigate(`/offers/${o.id}`) },
                  { label: 'Try this code', icon: <FlaskConical />, onSelect: () => preview.open(o.code) },
                ]}
              />
            </div>
          </div>

          {offerRules(o).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {offerRules(o).map((r) => <span key={r} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">{r}</span>)}
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{formatDate(o.validFrom)} – {formatDate(o.validUntil)}</span>
            <span className="flex items-center gap-2">
              <span>{formatUsage(o)}</span>
              <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold', look.pill)}>
                <span className={cn('h-1.5 w-1.5 rounded-full', look.dot)} />{OFFER_STATUS_BADGE[o.status].label}
              </span>
            </span>
          </div>
        </div>
      </div>
    )
  }

  const counts = stats.data?.byStatus
  const tabs: Array<{ value: string; label: string; count?: number }> = [
    { value: '', label: 'All', count: stats.data?.total },
    ...OFFER_STATUS_ORDER.map((s) => ({ value: s, label: OFFER_STATUS_BADGE[s].label, count: counts?.[s] })),
  ]

  return (
    <>
      <PageHeader
        title="Offers"
        description="Coupon codes customers use at checkout."
        actions={
          <>
            <Button variant="secondary" leftIcon={<FlaskConical className="h-4 w-4" />} onClick={() => preview.open('')}>Try a code</Button>
            <Can permission={PERMISSIONS.OFFERS_CREATE}><Link to="/offers/new"><Button leftIcon={<Plus className="h-4 w-4" />}>Add offer</Button></Link></Can>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Status" className="inline-flex max-w-full flex-wrap gap-1 rounded-[26px] bg-zinc-100/70 p-1.5 ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-0">
          {tabs.map((t) => {
            const active = filters.status === t.value
            return (
              <button
                key={t.value || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilters({ status: t.value })}
                className={cn(
                  'focus-ring !h-auto inline-flex items-center gap-2 rounded-full !px-4 py-2 text-sm font-semibold !shadow-none transition-colors',
                  active ? 'bg-white text-violet-700 !shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)] dark:bg-[#2a3354] dark:text-white' : 'text-slate-600 hover:text-violet-700 dark:text-slate-300 dark:hover:text-white',
                )}
              >
                {t.label}
                {t.count !== undefined && <span className={cn('grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold', active ? 'bg-violet-600 text-white' : 'bg-zinc-200/80 text-slate-500 dark:bg-white/10 dark:text-slate-300')}>{t.count}</span>}
              </button>
            )
          })}
        </div>
        <div className={FILTER_LOOK}><SearchInput value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search code or title" /></div>
      </div>
      <SortPills
        sorts={[{ field: 'sortOrder', label: 'Display order' }, { field: 'code', label: 'Code' }, { field: 'validUntil', label: 'Valid until' }, { field: 'usedCount', label: 'Usage' }]}
        sort={filters.sort}
        onChange={(sort) => setFilters({ sort })}
      />

      <div className="mt-5">
        {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-44 !rounded-[28px]" />)}</div>
        ) : !query.data?.offers.length ? (
          filters.search || filters.status
            ? <EmptyState title="No offers match" action={<Button variant="secondary" onClick={resetFilters}>Show all</Button>} />
            : <EmptyState icon={<TicketPercent className="h-5 w-5" />} title="No offers yet" action={<Can permission={PERMISSIONS.OFFERS_CREATE}><Link to="/offers/new"><Button>Add offer</Button></Link></Can>} />
        ) : (
          <div className={cn('grid gap-5 lg:grid-cols-2', query.isPlaceholderData && 'opacity-60')}>{query.data.offers.map(renderOffer)}</div>
        )}
      </div>
      <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />

      <OfferPreviewModal open={preview.isOpen} onOpenChange={(o) => !o && preview.close()} initialCode={preview.item ?? ''} />
    </>
  )
}
