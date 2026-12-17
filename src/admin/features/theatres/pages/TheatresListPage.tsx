import { Link, useNavigate } from 'react-router-dom'
import { Clapperboard, ImageOff, MoreHorizontal, Pencil, Plus, Power } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Card, EmptyState, ErrorState, IconButton, Menu, Pagination, SearchInput, Select, Skeleton, Switch, useToast,
} from '@/admin/components/ui'
import { PILL_SEARCH, PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatPaise } from '@/admin/lib/utils/money'
import { useSetTheatreActive, useTheatres } from '../api'
import type { Theatre } from '../types'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

const SORT_OPTIONS = [
  { value: 'sortOrder', label: 'Default order' },
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
  { value: 'capacityMax', label: 'Guests: low to high' },
  { value: '-capacityMax', label: 'Guests: high to low' },
  { value: 'weekdayPricePaise', label: 'Price: low to high' },
  { value: '-weekdayPricePaise', label: 'Price: high to low' },
]

/** One theatre as its own card. Click opens it for editing; the switch and menu act without opening it. */
function TheatreCard({ t, switching, onOpen, onToggle }: { t: Theatre; switching: boolean; onOpen: () => void; onToggle: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen() } }}
      className="focus-ring group flex cursor-pointer flex-col overflow-hidden rounded-[28px] bg-white text-left shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_40px_-24px_rgba(15,23,42,0.25)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(15,23,42,0.35)]"
    >
      <div className="relative aspect-[16/8] w-full overflow-hidden bg-slate-100">
        {t.images[0]
          ? <img src={t.images[0]} alt="" loading="lazy" className="h-full w-full object-cover object-[center_40%] transition-transform duration-300 group-hover:scale-[1.03]" />
          : <span className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-8 w-8" /></span>}
        <div className="absolute right-3 top-3" onClick={(e) => e.stopPropagation()}>
          <Menu
            trigger={<IconButton label={`Actions for ${t.name}`} className="!h-8 !w-8 !min-w-0 !rounded-full !p-0 bg-white/90 shadow-sm backdrop-blur" onClick={(e) => e.stopPropagation()}><MoreHorizontal className="h-4 w-4" /></IconButton>}
            items={[
              { label: 'Edit', icon: <Pencil />, onSelect: onOpen },
              { label: t.isActive ? 'Deactivate' : 'Activate', icon: <Power />, onSelect: onToggle },
            ]}
          />
        </div>
        {t.currentOffer && <div className="absolute left-3 top-3"><Badge tone="brand" className="px-3 py-1 font-semibold ring-0">{t.currentOffer}</Badge></div>}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight text-slate-900">{t.name}</h2>
            <p className="mt-0.5 truncate text-[13px] text-slate-400">{t.tagline || `/${t.slug}`}</p>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100/80 px-3 py-1 text-xs font-medium tabular-nums text-slate-600">{t.capacityMin}–{t.capacityMax} guests</span>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-violet-50/60 px-4 py-3"><dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Weekday</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{formatPaise(t.weekdayPricePaise)}</dd></div>
          <div className="rounded-2xl bg-slate-100/70 px-4 py-3"><dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Weekend</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{formatPaise(t.weekendPricePaise)}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-slate-400">
          Extra guest{' '}
          <span className="font-medium tabular-nums text-slate-600">
            {t.extraGuestPricePaise > 0 && t.capacityMax > t.capacityMin ? `+${t.capacityMax - t.capacityMin} · ${formatPaise(t.extraGuestPricePaise)} each` : '—'}
          </span>
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 [margin-top:1.25rem]" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs font-medium text-slate-500">{t.isActive ? 'Active' : 'Inactive'}</span>
          <Switch checked={t.isActive} onChange={onToggle} disabled={switching} />
        </div>
      </div>
    </div>
  )
}

export default function TheatresListPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [filters, setFilters, resetFilters] = useUrlFilters({ page: 1, search: '', status: '', sort: 'sortOrder' })
  const setActive = useSetTheatreActive()

  const query = useTheatres({
    page: filters.page,
    limit: 20,
    sort: filters.sort,
    search: filters.search || undefined,
    isActive: filters.status ? filters.status === 'active' : undefined,
  })

  const toggleActive = (t: Theatre) => {
    setActive.mutate(
      { id: t.id, isActive: !t.isActive },
      {
        onSuccess: (saved) => toast.success(`${saved.name} is now ${saved.isActive ? 'active' : 'inactive'}`),
        onError: (err) => toast.error('Could not change status', errorMessage(err)),
      },
    )
  }

  const hasFilters = Boolean(filters.search || filters.status)

  return (
    <>
      <PageHeader
        title="Theatres"
        description="Theatres customers can book, with their capacity, prices and photos."
        actions={<Can permission={PERMISSIONS.THEATRES_CREATE}><Link to="/theatres/new"><Button className="h-11 rounded-full bg-gradient-to-r from-violet-600 to-violet-500 px-6 font-semibold shadow-[0_10px_24px_-10px_rgba(124,58,237,0.65)] transition-all hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_14px_28px_-10px_rgba(124,58,237,0.7)]" leftIcon={<Plus className="h-4 w-4" />}>Add theatre</Button></Link></Can>}
      />

      <Card className="border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-3 px-1 pb-1">
          <SearchInput className={PILL_SEARCH} value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search by name or slug" />
          <div className="w-40">
            <Select className={PILL_SELECT} aria-label="Status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="All statuses" options={STATUS_OPTIONS} />
          </div>
          <div className="w-52"><Select className={PILL_SELECT} aria-label="Sort by" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value })} options={SORT_OPTIONS} /></div>
          {hasFilters && <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>}
        </div>

        <div className="mt-6">
          {query.error ? (
            <ErrorState error={query.error} retry={() => query.refetch()} />
          ) : query.isLoading || query.isPlaceholderData ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-80 rounded-[28px]" />)}</div>
          ) : !query.data?.theatres.length ? (
            hasFilters ? (
              <EmptyState title="No theatres match" description="Try a different search or clear the filters." action={<Button variant="secondary" onClick={resetFilters}>Clear filters</Button>} />
            ) : (
              <EmptyState icon={<Clapperboard className="h-5 w-5" />} title="No theatres yet" description="Add your first theatre to start taking bookings." action={<Can permission={PERMISSIONS.THEATRES_CREATE}><Link to="/theatres/new"><Button>Add theatre</Button></Link></Can>} />
            )
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {query.data.theatres.map((t) => (
                <TheatreCard
                  key={t.id}
                  t={t}
                  switching={setActive.isPending && setActive.variables?.id === t.id}
                  onOpen={() => navigate(`/theatres/${t.id}`)}
                  onToggle={() => toggleActive(t)}
                />
              ))}
            </div>
          )}
        </div>
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>
    </>
  )
}
