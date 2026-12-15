import { Link, useNavigate } from 'react-router-dom'
import { Clapperboard, ImageOff, MoreHorizontal, Pencil, Plus, Power, Tag, Users } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Button, EmptyState, ErrorState, FILTER_LOOK, IconButton, Menu, Pagination, SearchInput, Select, Skeleton, SortPills, Switch, useToast,
} from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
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
        actions={<Can permission={PERMISSIONS.THEATRES_CREATE}><Link to="/theatres/new"><Button leftIcon={<Plus className="h-4 w-4" />}>Add theatre</Button></Link></Can>}
      />

      <div className={cn('mb-5', FILTER_LOOK)}>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Search by name or slug" />
          <div className="w-40">
            <Select aria-label="Status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="All statuses" options={STATUS_OPTIONS} />
          </div>
          {hasFilters && <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>}
        </div>
        <SortPills
          sorts={[{ field: 'sortOrder', label: 'Display order' }, { field: 'name', label: 'Name' }, { field: 'capacityMax', label: 'Guests' }, { field: 'weekdayPricePaise', label: 'Price' }]}
          sort={filters.sort}
          onChange={(sort) => setFilters({ sort })}
        />
      </div>

      {query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : query.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 !rounded-[28px]" />)}</div>
      ) : !query.data?.theatres.length ? (
        hasFilters ? (
          <EmptyState title="No theatres match" description="Try a different search or clear the filters." action={<Button variant="secondary" onClick={resetFilters}>Clear filters</Button>} />
        ) : (
          <EmptyState icon={<Clapperboard className="h-5 w-5" />} title="No theatres yet" description="Add your first theatre to start taking bookings." action={<Can permission={PERMISSIONS.THEATRES_CREATE}><Link to="/theatres/new"><Button>Add theatre</Button></Link></Can>} />
        )
      ) : (
        <ul className={cn('grid gap-5 sm:grid-cols-2 xl:grid-cols-3', query.isPlaceholderData && 'opacity-60')}>
          {query.data.theatres.map((t) => (
            <li key={t.id}>
              <article
                onClick={() => navigate(`/theatres/${t.id}`)}
                className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[28px] bg-white p-2.5 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] ring-1 ring-zinc-200/60 transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-18px_rgba(79,70,229,0.45)] dark:bg-[#12172a] dark:shadow-none dark:ring-white/[0.07]"
              >
                <div className="relative aspect-[16/9] overflow-hidden rounded-[20px] bg-zinc-100 dark:bg-white/[0.06]">
                  {t.images[0] ? (
                    <img src={t.images[0]} alt="" loading="lazy" className={cn('h-full w-full object-cover transition-transform duration-500 group-hover:scale-105', !t.isActive && 'grayscale')} />
                  ) : (
                    <span className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-6 w-6" /></span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" aria-hidden="true" />
                  <div className="absolute left-3 top-3" onClick={(e) => e.stopPropagation()}>
                    <span className="flex items-center gap-2 rounded-full bg-white/90 py-1 pl-3 pr-1.5 text-xs font-semibold text-slate-700 backdrop-blur dark:bg-[#12172a]/90 dark:text-slate-200">
                      {t.isActive ? 'Active' : 'Inactive'}
                      <Switch checked={t.isActive} onChange={() => toggleActive(t)} disabled={setActive.isPending && setActive.variables?.id === t.id} />
                    </span>
                  </div>
                  <div className="absolute right-3 top-3" onClick={(e) => e.stopPropagation()}>
                    <Menu
                      trigger={<IconButton label={`Actions for ${t.name}`} className="!rounded-full !border-0 !bg-white/90 !text-slate-700 backdrop-blur hover:!bg-white"><MoreHorizontal className="h-4 w-4" /></IconButton>}
                      items={[
                        { label: 'Edit', icon: <Pencil />, onSelect: () => navigate(`/theatres/${t.id}`) },
                        { label: t.isActive ? 'Deactivate' : 'Activate', icon: <Power />, onSelect: () => toggleActive(t) },
                      ]}
                    />
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h3 className="truncate font-display text-xl font-bold drop-shadow">{t.name}</h3>
                    <p className="truncate text-xs text-white/85">{t.tagline || `/${t.slug}`}</p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-4 p-3.5 pt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-zinc-50 px-3.5 py-2.5 dark:bg-[#181e34]">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Weekday</p>
                      <p className="font-display text-lg font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(t.weekdayPricePaise)}</p>
                    </div>
                    <div className="rounded-2xl bg-zinc-50 px-3.5 py-2.5 dark:bg-[#181e34]">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Weekend</p>
                      <p className="font-display text-lg font-bold tabular-nums text-[#0f172b] dark:text-white">{formatPaise(t.weekendPricePaise)}</p>
                    </div>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1.5 font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-200">
                      <Users className="h-3.5 w-3.5" />{t.capacityMin}–{t.capacityMax} guests
                    </span>
                    {t.overflow?.enabled && t.overflow.extraGuests ? <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1.5 font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">+{t.overflow.extraGuests} extra · {formatPaise(t.overflow.perGuestPaise)} each</span> : null}
                    {t.currentOffer && <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1.5 font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200"><Tag className="h-3.5 w-3.5" />{t.currentOffer}</span>}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 empty:hidden [&>div]:border-t-0 [&>div]:px-1"><Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} /></div>
    </>
  )
}
