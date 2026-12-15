import { Link, useNavigate } from 'react-router-dom'
import { Gift, ImageOff, MoreHorizontal, Pencil, Plus } from 'lucide-react'
import {
  Button, EmptyState, ErrorState, FILTER_LOOK, IconButton, Menu, Pagination, SearchInput, Select, Skeleton, SortPills, useToast,
} from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatPaise } from '@/admin/lib/utils/money'
import { useAddonCategories, useAddons, useSetAddonStatus, useSetVariantStock } from '../api'
import type { Addon, AddonListParams } from '../types'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'

const STATUS_OPTIONS = [
  { value: 'listed', label: 'Listed' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'out', label: 'Out of stock' },
]

const statusParams = (status: string): Pick<AddonListParams, 'isAvailable' | 'isOutOfStock'> =>
  status === 'listed' ? { isAvailable: true } : status === 'hidden' ? { isAvailable: false } : status === 'out' ? { isOutOfStock: true } : {}

/** Filterable list of add-ons with quick listed / stock switches. */
export function AddonsTable() {
  const navigate = useNavigate()
  const toast = useToast()
  const [filters, setFilters, resetFilters] = useUrlFilters({ page: 1, search: '', category: '', status: '', sort: 'sortOrder' })
  const categories = useAddonCategories()
  const setStatus = useSetAddonStatus()
  const setVariantStock = useSetVariantStock()

  const query = useAddons({
    page: filters.page,
    limit: 25,
    sort: filters.sort,
    search: filters.search || undefined,
    category: filters.category || undefined,
    ...statusParams(filters.status),
  })

  const quick = (a: Addon, change: { isAvailable?: boolean; isOutOfStock?: boolean }, done: string) =>
    setStatus.mutate({ id: a.id, ...change }, {
      onSuccess: () => toast.success(done),
      onError: (err) => toast.error('Could not update', errorMessage(err)),
    })

  const busy = (a: Addon) => setStatus.isPending && setStatus.variables?.id === a.id

  const hasFilters = Boolean(filters.search || filters.category || filters.status)

  const toggle = (on: boolean, label: string, onClick: () => void, disabled: boolean) => (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-full text-[13px] font-semibold transition-colors disabled:opacity-60',
        on ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-zinc-100 text-slate-500 hover:bg-zinc-200/80 dark:bg-white/[0.06] dark:text-slate-400',
      )}
    >
      <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', on ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-500')} />
      {label}
    </button>
  )

  const renderAddon = (a: Addon) => {
    const from = a.hasVariants && a.variants.length ? Math.min(...a.variants.map((v) => v.pricePaise)) : null
    return (
      <div
        key={a.id}
        role="link"
        tabIndex={0}
        onClick={() => navigate(`/addons/${a.id}`)}
        onKeyDown={(e) => e.key === 'Enter' && navigate(`/addons/${a.id}`)}
        className={cn('focus-ring group flex h-full cursor-pointer flex-col rounded-[28px] bg-white p-2.5 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-transform hover:-translate-y-0.5 dark:bg-[#12172a] dark:shadow-none', (!a.isAvailable || a.isOutOfStock) && 'opacity-80')}
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-zinc-100 dark:bg-white/[0.05]">
          {a.image
            ? <img src={a.image} alt="" loading="lazy" className="h-full w-full origin-top object-cover object-top transition-transform duration-500 group-hover:scale-105" />
            : <span className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-6 w-6" /></span>}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {a.isOutOfStock && <span className="rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow">Out of stock</span>}
            {!a.isAvailable && <span className="rounded-full bg-slate-800/80 px-2.5 py-1 text-[11px] font-semibold text-white shadow backdrop-blur">Hidden</span>}
          </div>
          <div className="absolute right-2.5 top-2.5" onClick={(e) => e.stopPropagation()}>
            <Menu
              trigger={<IconButton label={`Actions for ${a.name}`} className="!rounded-full !bg-white/90 !text-slate-700 shadow backdrop-blur hover:!bg-white dark:!bg-[#12172a]/90 dark:!text-slate-100" onClick={(e) => e.stopPropagation()}><MoreHorizontal className="h-4 w-4" /></IconButton>}
              items={[{ label: 'Edit', icon: <Pencil />, onSelect: () => navigate(`/addons/${a.id}`) }]}
            />
          </div>
        </div>

        <div className="px-3 pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold text-slate-900 dark:text-white">{a.name}</p>
              <p className="mt-1 truncate text-[13px] text-slate-500 dark:text-slate-400">{a.category.name}{a.leadTimeHours ? ` · ${a.leadTimeHours}h notice` : ''}{` · ${a.theatres.length ? a.theatres.map((t) => t.name).join(', ') : 'All theatres'}`}</p>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              {from !== null ? (
                <>
                  <p className="text-[11px] leading-none text-slate-400">from</p>
                  <p className="mt-1 font-display text-lg font-bold leading-none text-violet-600 dark:text-violet-300">{formatPaise(from)}</p>
                </>
              ) : (
                <>
                  {a.originalPricePaise !== null && <p className="text-xs leading-none text-slate-400 line-through">{formatPaise(a.originalPricePaise)}</p>}
                  <p className={cn('font-display text-lg font-bold leading-none text-violet-600 dark:text-violet-300', a.originalPricePaise !== null && 'mt-1')}>{formatPaise(a.pricePaise)}</p>
                </>
              )}
            </div>
          </div>

          {a.hasVariants && (
            <div className="mt-3 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()} title="Tap a size to switch its stock">
              {a.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  title={v.isOutOfStock ? 'Out of stock: tap to restock' : 'In stock: tap to mark out of stock'}
                  disabled={setVariantStock.isPending}
                  onClick={() => setVariantStock.mutate(
                    { addonId: a.id, variantId: v.id, isOutOfStock: !v.isOutOfStock },
                    {
                      onSuccess: () => toast.success(`${a.name} ${v.label} ${v.isOutOfStock ? 'back in stock' : 'out of stock'}`),
                      onError: (err) => toast.error('Could not update', errorMessage(err)),
                    },
                  )}
                  className={cn(
                    'focus-ring rounded-full px-3 py-1 text-xs font-semibold tabular-nums transition-colors',
                    v.isOutOfStock ? 'bg-rose-50 text-rose-600 line-through dark:bg-rose-500/15 dark:text-rose-300' : 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-500/20 dark:text-violet-200 dark:hover:bg-violet-500/30',
                  )}
                >
                  {v.label} {formatPaise(v.pricePaise)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 px-1 pb-1 pt-4" onClick={(e) => e.stopPropagation()}>
          {toggle(a.isAvailable, 'Listed', () => quick(a, { isAvailable: !a.isAvailable }, `${a.name} ${a.isAvailable ? 'hidden' : 'listed'}`), busy(a))}
          {toggle(!a.isOutOfStock, 'In stock', () => quick(a, { isOutOfStock: !a.isOutOfStock }, `${a.name} ${a.isOutOfStock ? 'back in stock' : 'out of stock'}`), busy(a))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className={cn('flex flex-wrap items-center gap-3', FILTER_LOOK)}>
        <SearchInput value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search add-ons" />
        <div className="w-48">
          <Select aria-label="Category" value={filters.category} onChange={(e) => setFilters({ category: e.target.value })} placeholder="All categories" options={(categories.data ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.addonCount})` }))} />
        </div>
        <div className="w-44">
          <Select aria-label="Status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} />
        </div>
        {hasFilters && <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>}
        <div className="flex-1" />
        <Can permission={PERMISSIONS.ADDONS_CREATE}><Link to="/addons/new"><Button leftIcon={<Plus className="h-4 w-4" />}>Add add-on</Button></Link></Can>
      </div>
      <SortPills
        sorts={[{ field: 'sortOrder', label: 'Display order' }, { field: 'name', label: 'Name' }, { field: 'startingPricePaise', label: 'Price' }]}
        sort={filters.sort}
        onChange={(sort) => setFilters({ sort })}
      />

      <div className="mt-5">
        {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-80 !rounded-[28px]" />)}</div>
        ) : !query.data?.addons.length ? (
          hasFilters
            ? <EmptyState title="No add-ons match" action={<Button variant="secondary" onClick={resetFilters}>Clear filters</Button>} />
            : <EmptyState icon={<Gift className="h-5 w-5" />} title="No add-ons yet" action={<Can permission={PERMISSIONS.ADDONS_CREATE}><Link to="/addons/new"><Button>Add add-on</Button></Link></Can>} />
        ) : (
          <div className={cn('grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', query.isPlaceholderData && 'opacity-60')}>{query.data.addons.map(renderAddon)}</div>
        )}
      </div>
      <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
    </div>
  )
}
