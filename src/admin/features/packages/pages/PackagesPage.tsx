import { useState, type ReactNode } from 'react'
import { Award, Check, Crown, Gem, Medal, MoreHorizontal, Package as PackageIcon, Pencil, Plus, Sparkles, Trash2, Users } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Button, ConfirmDialog, EmptyState, ErrorState, FILTER_LOOK, IconButton, Menu, ROW_CARD, SearchInput, Select, Skeleton, Switch, useToast,
} from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatPaise } from '@/admin/lib/utils/money'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useDeletePackage, usePackages, useSetPackageStatus } from '../api'
import { TIER_OPTIONS, tierOption } from '../constants'
import { PackageFormModal } from '../components/PackageFormModal'
import { packageItems } from '../utils'
import type { CelebrationPackage, PackageTier } from '../types'
import { Can } from '@/admin/auth/guards'

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'website', label: 'On website' },
  { value: 'admin_only', label: 'Admin bookings only' },
]
/** status filter -> list query */
const STATUS_QUERY: Record<string, { isAvailable?: boolean; showOnWebsite?: boolean }> = {
  active: { isAvailable: true },
  inactive: { isAvailable: false },
  website: { isAvailable: true, showOnWebsite: true },
  admin_only: { isAvailable: true, showOnWebsite: false },
}

/** Each tier is a "royal pass": a metallic band in the tier's own colour, then the details on the pass below it. */
const TIER_LOOK: Record<PackageTier, { icon: ReactNode; band: string; ink: string; pill: string; tick: string }> = {
  silver: { icon: <Medal />, band: 'linear-gradient(120deg,#3f4b5f 0%,#94a3b8 48%,#475569 100%)', ink: 'text-white', pill: 'text-slate-700', tick: 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-200' },
  gold: { icon: <Crown />, band: 'linear-gradient(120deg,#a8620a 0%,#f7c859 48%,#b4690e 100%)', ink: 'text-[#2b1700]', pill: 'text-amber-800', tick: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' },
  diamond: { icon: <Gem />, band: 'linear-gradient(120deg,#075985 0%,#38bdf8 48%,#0369a1 100%)', ink: 'text-white', pill: 'text-sky-700', tick: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300' },
  platinum: { icon: <Award />, band: 'linear-gradient(120deg,#3b1a7a 0%,#8b5cf6 48%,#312e81 100%)', ink: 'text-white', pill: 'text-violet-700', tick: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300' },
  custom: { icon: <Sparkles />, band: 'linear-gradient(120deg,#065f46 0%,#34d399 48%,#047857 100%)', ink: 'text-white', pill: 'text-emerald-700', tick: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300' },
}

function PackageCard({ pkg, canDelete, onEdit, onDelete }: { pkg: CelebrationPackage; canDelete: boolean; onEdit: () => void; onDelete: () => void }) {
  const toast = useToast()
  const setStatus = useSetPackageStatus()
  const tier = tierOption(pkg.tier)
  const look = TIER_LOOK[pkg.tier] ?? TIER_LOOK.custom
  const change = (status: { isAvailable?: boolean; showOnWebsite?: boolean }, done: string) =>
    setStatus.mutate({ id: pkg.id, ...status }, {
      onSuccess: () => toast.success(done),
      onError: (err) => toast.error(errorMessage(err)),
    })
  const setActive = (on: boolean) => change({ isAvailable: on }, on ? `${pkg.name} is active` : `${pkg.name} is inactive: hidden everywhere`)
  const setOnWebsite = (on: boolean) => change({ showOnWebsite: on }, on ? `${pkg.name} is shown on the website` : `${pkg.name} is hidden from the website (admin bookings only)`)
  const same = pkg.pricePaise === pkg.weekendPricePaise

  return (
    <section aria-label={pkg.name} className={cn(ROW_CARD, 'relative flex flex-col overflow-hidden !p-0', !pkg.isAvailable && 'opacity-75')}>
      {/* the pass band */}
      <div className={cn('relative overflow-hidden px-7 pb-8 pt-6', look.ink)} style={{ background: look.band }}>
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-white/25 blur-2xl" />
        <span aria-hidden className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'repeating-linear-gradient(115deg, transparent 0 14px, rgba(255,255,255,0.18) 14px 15px)' }} />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/25 ring-1 ring-white/50 backdrop-blur [&>svg]:h-6 [&>svg]:w-6">{look.icon}</span>
            <span className="text-[11px] font-bold uppercase tracking-[0.3em] opacity-90">{tier.label} pass</span>
          </div>
          <div className="flex items-center gap-2">
            {pkg.badge && <span className={cn('rounded-full bg-white px-3 py-1 text-[11px] font-bold shadow-sm', look.pill)}>{pkg.badge}</span>}
            <Menu
              items={[
                { label: 'Edit', icon: <Pencil />, onSelect: onEdit },
                ...(canDelete ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: onDelete }] : []),
              ]}
              trigger={<IconButton label={`Actions for ${pkg.name}`} className="!bg-white/25 !text-inherit hover:!bg-white/40"><MoreHorizontal className="h-4 w-4" /></IconButton>}
            />
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-2xl font-extrabold tracking-tight drop-shadow-sm">{pkg.name}</h2>
            {pkg.description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed opacity-90">{pkg.description}</p>}
          </div>
          <div className="text-right">
            <p className="text-4xl font-extrabold tabular-nums leading-none tracking-tight drop-shadow-sm">{formatPaise(pkg.pricePaise)}</p>
            <p className="mt-1.5 text-xs opacity-90">{same ? 'every day' : <>weekday · <span className="font-bold">{formatPaise(pkg.weekendPricePaise)}</span> weekend</>}</p>
          </div>
        </div>
      </div>

      {/* tear line with notches (same colour as the page) */}
      <div className="relative h-0">
        <span aria-hidden className="absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
        <span aria-hidden className="absolute -right-3.5 -top-3.5 h-7 w-7 rounded-full bg-[#F6F7FB] dark:bg-[#090b16]" />
        <span aria-hidden className="absolute inset-x-6 top-0 border-t-2 border-dashed border-zinc-200 dark:border-white/10" />
      </div>

      <div className="flex flex-1 flex-col p-7 pt-8">
        <ul className="grid flex-1 content-start gap-x-6 gap-y-2.5 text-sm text-slate-700 dark:text-slate-200 sm:grid-cols-2">
          {packageItems(pkg).slice(0, 6).map((inc) => (
            <li key={inc} className="flex items-start gap-2.5">
              <span className={cn('mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full', look.tick)}><Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /></span>
              {inc}
            </li>
          ))}
          {packageItems(pkg).length > 6 && <li className="pl-7 text-xs font-medium text-violet-600 dark:text-violet-300">+{packageItems(pkg).length - 6} more</li>}
        </ul>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300"><Users className="h-3.5 w-3.5" aria-hidden="true" />{pkg.includedGuests} guests</span>
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">{pkg.theatres.length ? pkg.theatres.map((t) => t.name).join(', ') : 'Every theatre'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Switch checked={pkg.isAvailable} disabled={setStatus.isPending} onChange={setActive} label="Active" />
            <Switch checked={pkg.isAvailable && pkg.showOnWebsite} disabled={setStatus.isPending || !pkg.isAvailable} onChange={setOnWebsite} label="On website" />
          </div>
        </div>
      </div>
    </section>
  )
}

/** Website packages (Silver, Gold, ...), shown on the customer Packages page. */
export default function PackagesPage() {
  const toast = useToast()
  const { can } = useAuth()
  const [f, setFilters, reset] = useUrlFilters({ search: '', tier: '', status: '' })
  const query = usePackages({
    limit: 100,
    sort: 'sortOrder',
    search: f.search || undefined,
    tier: (f.tier || undefined) as PackageTier | undefined,
    ...(STATUS_QUERY[f.status] ?? {}),
  })
  const [editing, setEditing] = useState<CelebrationPackage | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CelebrationPackage | null>(null)
  const remove = useDeletePackage()
  const packages = query.data?.packages ?? []
  const hasFilters = Boolean(f.search || f.tier || f.status)

  const confirmDelete = () => {
    if (!deleting) return
    remove.mutate(deleting.id, {
      onSuccess: () => { toast.success(`${deleting.name} deleted`); setDeleting(null) },
      onError: (err) => toast.error(errorMessage(err)),
    })
  }

  return (
    <>
      <PageHeader
        title="Packages"
        description="Celebration packages on the website's Packages page."
        actions={<Can permission={PERMISSIONS.PACKAGES_CREATE}><Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add package</Button></Can>}
      />

      <div className={cn('mb-5 flex flex-wrap items-center gap-3', FILTER_LOOK)}>
        <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name or inclusion" />
        <div className="w-40"><Select aria-label="Tier" value={f.tier} onChange={(e) => setFilters({ tier: e.target.value })} placeholder="Any tier" options={TIER_OPTIONS.map(({ value, label }) => ({ value, label }))} /></div>
        <div className="w-40"><Select aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
        {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
      </div>

      {query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : query.isLoading ? (
        <div className="grid items-stretch gap-5 md:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[26rem] !rounded-[28px]" />)}</div>
      ) : packages.length === 0 ? (
        <>
          <EmptyState
            icon={<PackageIcon className="h-5 w-5" />}
            title={hasFilters ? 'No packages match' : 'No packages yet'}
            action={hasFilters ? <Button variant="secondary" onClick={reset}>Clear filters</Button> : <Can permission={PERMISSIONS.PACKAGES_CREATE}><Button onClick={() => setEditing('new')}>Add package</Button></Can>}
          />
        </>
      ) : (
        <div className="grid items-stretch gap-5 md:grid-cols-2">
          {packages.map((p) => (
            <PackageCard key={p.id} pkg={p} canDelete={can(PERMISSIONS.PACKAGES_DELETE)} onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />
          ))}
        </div>
      )}

      <PackageFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} pkg={editing && editing !== 'new' ? editing : undefined} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'package'}?`}
        description="It disappears from the website. This cannot be undone from the admin panel."
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={confirmDelete}
      />
    </>
  )
}
