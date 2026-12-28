import { Link, useNavigate } from 'react-router-dom'
import { Gift, ImageOff, MoreHorizontal, Pencil, Plus } from 'lucide-react'
import {
  Button, Card, EmptyState, ErrorState, IconButton, Menu, Pagination, SearchInput, Select, Skeleton, Switch, useToast,
} from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SEARCH, PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatPaise } from '@/admin/lib/utils/money'
import { useAddonCategories, useAddons, useSetAddonStatus, useSetVariantStock } from '../api'
import type { Addon, AddonListParams, AddonStatus } from '../types'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'

const STATUS_OPTIONS = [
  { value: 'listed', label: 'Listed' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'out', label: 'Out of stock' },
  { value: 'admin', label: 'Admin only' },
  { value: 'home', label: 'On the home page' },
]

const statusParams = (status: string): Pick<AddonListParams, 'isAvailable' | 'isOutOfStock' | 'adminOnly' | 'showOnHome'> =>
  status === 'listed' ? { isAvailable: true } : status === 'hidden' ? { isAvailable: false } : status === 'out' ? { isOutOfStock: true } : status === 'admin' ? { adminOnly: true } : status === 'home' ? { showOnHome: true } : {}

const SORT_OPTIONS = [
  { value: 'sortOrder', label: 'Default order' },
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
  { value: 'startingPricePaise', label: 'Price: low to high' },
  { value: '-startingPricePaise', label: 'Price: high to low' },
]

/** One add-on as its own card. Click opens it for editing; switches and size chips act without opening it. */
function AddonCard({ a, busy, variantBusy, onOpen, onQuick, onVariant }: {
  a: Addon
  busy: boolean
  variantBusy: boolean
  onOpen: () => void
  onQuick: (change: AddonStatus, done: string) => void
  onVariant: (v: Addon['variants'][number]) => void
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen() } }}
      className="focus-ring group flex cursor-pointer flex-col overflow-hidden rounded-[28px] bg-white text-left shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_40px_-24px_rgba(15,23,42,0.25)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(15,23,42,0.35)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {a.image
          ? <img src={a.image} alt="" loading="lazy" className="h-full w-full object-cover object-[center_30%] transition-transform duration-300 group-hover:scale-[1.03]" />
          : <span className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-8 w-8" /></span>}
        <div className="absolute right-3 top-3" onClick={(e) => e.stopPropagation()}>
          <Menu
            trigger={<IconButton label={`Actions for ${a.name}`} className="!h-8 !w-8 !min-w-0 !rounded-full !p-0 bg-white/90 shadow-sm backdrop-blur" onClick={(e) => e.stopPropagation()}><MoreHorizontal className="h-4 w-4" /></IconButton>}
            items={[{ label: 'Edit', icon: <Pencil />, onSelect: onOpen }]}
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-violet-600">
          <span className="truncate">{a.category.name}{a.leadTimeHours ? ` · ${a.leadTimeHours}h notice` : ''}</span>
          {a.adminOnly && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] tracking-wide text-amber-800" title="Only for manual bookings, not on the website">Admin only</span>}
        </p>
        <h2 className="mt-1.5 truncate text-[17px] font-semibold tracking-tight text-slate-900">{a.name}</h2>
        {a.hasVariants ? (
          <div className="mt-3 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
            {a.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                title={v.isOutOfStock ? 'Out of stock: tap to restock' : 'In stock: tap to mark out of stock'}
                disabled={variantBusy}
                onClick={() => onVariant(v)}
                className={cn(
                  'focus-ring rounded-full border px-3 py-1 text-xs tabular-nums',
                  v.isOutOfStock ? 'border-red-200 bg-red-50 text-red-600 line-through' : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300',
                )}
              >
                {v.label} {formatPaise(v.pricePaise)}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-3 tabular-nums">
            <span className="text-xl font-semibold text-slate-900">{formatPaise(a.pricePaise)}</span>
            {a.originalPricePaise !== null && <span className="ml-2 text-sm text-slate-400 line-through">{formatPaise(a.originalPricePaise)}</span>}
          </p>
        )}
        <p className="mt-3 truncate text-xs text-slate-400">{a.theatres.length ? a.theatres.map((t) => t.name).join(', ') : 'All theatres'}</p>
        <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 [margin-top:1.25rem]" onClick={(e) => e.stopPropagation()}>
          <Switch checked={a.isAvailable} disabled={busy} onChange={(on) => onQuick({ isAvailable: on }, `${a.name} ${on ? 'listed' : 'hidden'}`)} label="Listed" />
          <Switch checked={!a.isOutOfStock} disabled={busy} onChange={(on) => onQuick({ isOutOfStock: !on }, `${a.name} ${on ? 'back in stock' : 'out of stock'}`)} label="In stock" />
          {!a.adminOnly && <Switch checked={Boolean(a.showOnHome)} disabled={busy} onChange={(on) => onQuick({ showOnHome: on }, `${a.name} ${on ? 'picked for' : 'no longer picked for'} the home page`)} label="Home page" />}
        </div>
      </div>
    </div>
  )
}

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

  const quick = (a: Addon, change: AddonStatus, done: string) =>
    setStatus.mutate({ id: a.id, ...change }, {
      onSuccess: () => toast.success(done),
      onError: (err) => toast.error('Could not update', errorMessage(err)),
    })

  const busy = (a: Addon) => setStatus.isPending && setStatus.variables?.id === a.id

  const variantToggle = (a: Addon, v: Addon['variants'][number]) =>
    setVariantStock.mutate(
      { addonId: a.id, variantId: v.id, isOutOfStock: !v.isOutOfStock },
      {
        onSuccess: () => toast.success(`${a.name} ${v.label} ${v.isOutOfStock ? 'back in stock' : 'out of stock'}`),
        onError: (err) => toast.error('Could not update', errorMessage(err)),
      },
    )

  const hasFilters = Boolean(filters.search || filters.category || filters.status)

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center gap-3 px-1 pb-1">
        <SearchInput className={`${PILL_SEARCH} sm:!w-64`} value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search add-ons" />
        <div className="w-40">
          <Select className={PILL_SELECT} aria-label="Category" value={filters.category} onChange={(e) => setFilters({ category: e.target.value })} placeholder="All categories" options={(categories.data ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.addonCount})` }))} />
        </div>
        <div className="w-36">
          <Select className={PILL_SELECT} aria-label="Status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} />
        </div>
        <div className="w-44"><Select className={PILL_SELECT} aria-label="Sort by" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value })} options={SORT_OPTIONS} /></div>
        {hasFilters && <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>}
        <div className="flex-1" />
        <Can permission={PERMISSIONS.ADDONS_CREATE}><Link to="/addons/new"><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />}>Add add-on</Button></Link></Can>
      </div>
      <div className="mt-6">
        {query.error ? (
          <ErrorState error={query.error} retry={() => query.refetch()} />
        ) : query.isLoading || query.isPlaceholderData ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 rounded-[28px]" />)}</div>
        ) : !query.data?.addons.length ? (
          hasFilters
            ? <EmptyState title="No add-ons match" action={<Button variant="secondary" onClick={resetFilters}>Clear filters</Button>} />
            : <EmptyState icon={<Gift className="h-5 w-5" />} title="No add-ons yet" action={<Can permission={PERMISSIONS.ADDONS_CREATE}><Link to="/addons/new"><Button>Add add-on</Button></Link></Can>} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {query.data.addons.map((a) => (
              <AddonCard
                key={a.id}
                a={a}
                busy={busy(a)}
                variantBusy={setVariantStock.isPending}
                onOpen={() => navigate(`/addons/${a.id}`)}
                onQuick={(change, done) => quick(a, change, done)}
                onVariant={(v) => variantToggle(a, v)}
              />
            ))}
          </div>
        )}
      </div>
      <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
    </Card>
  )
}
