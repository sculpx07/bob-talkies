import { useState } from 'react'
import { Check, MoreHorizontal, Package as PackageIcon, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, LoadingBlock, Menu, SearchInput, Select, Switch, useToast,
} from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SEARCH, PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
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

/** Visual-only: each tier gets its own colour theme (card tint, accent bar, price tile, tick colour). */
const TIER_THEME: Record<PackageTier, { card: string; bar: string; tile: string; tick: string; chip: string }> = {
  silver: { card: 'to-slate-100/80 border-slate-200/80', bar: 'from-slate-300 to-slate-400', tile: 'bg-slate-100/80', tick: 'bg-slate-200 text-slate-600', chip: 'bg-slate-100 text-slate-700' },
  gold: { card: 'to-amber-100/70 border-amber-200/70', bar: 'from-amber-300 to-amber-500', tile: 'bg-amber-100/60', tick: 'bg-amber-100 text-amber-700', chip: 'bg-amber-100 text-amber-800' },
  diamond: { card: 'to-sky-100/70 border-sky-200/70', bar: 'from-sky-300 to-sky-500', tile: 'bg-sky-100/60', tick: 'bg-sky-100 text-sky-700', chip: 'bg-sky-100 text-sky-800' },
  platinum: { card: 'to-violet-100/70 border-violet-200/70', bar: 'from-violet-400 to-violet-600', tile: 'bg-violet-100/60', tick: 'bg-violet-100 text-violet-700', chip: 'bg-violet-100 text-violet-800' },
  custom: { card: 'to-emerald-100/60 border-emerald-200/70', bar: 'from-emerald-300 to-emerald-500', tile: 'bg-emerald-100/50', tick: 'bg-emerald-100 text-emerald-700', chip: 'bg-emerald-100 text-emerald-800' },
}

function PackageCard({ pkg, canDelete, onEdit, onDelete }: { pkg: CelebrationPackage; canDelete: boolean; onEdit: () => void; onDelete: () => void }) {
  const toast = useToast()
  const setStatus = useSetPackageStatus()
  const tier = tierOption(pkg.tier)
  const th = TIER_THEME[tier.value]
  const change = (status: { isAvailable?: boolean; showOnWebsite?: boolean }, done: string) =>
    setStatus.mutate({ id: pkg.id, ...status }, {
      onSuccess: () => toast.success(done),
      onError: (err) => toast.error(errorMessage(err)),
    })
  const setActive = (on: boolean) => change({ isAvailable: on }, on ? `${pkg.name} is active` : `${pkg.name} is inactive: hidden everywhere`)
  const setOnWebsite = (on: boolean) => change({ showOnWebsite: on }, on ? `${pkg.name} is shown on the website` : `${pkg.name} is hidden from the website (admin bookings only)`)

  return (
    <Card className={`relative flex flex-col overflow-hidden !rounded-[28px] !border-0 bg-gradient-to-b from-white via-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_40px_-24px_rgba(15,23,42,0.25)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(15,23,42,0.35)] ${th.card}`} aria-label={pkg.name}>
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${th.bar}`} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={tier.tone} className={`px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ring-0 ${th.chip}`}>{tier.label}</Badge>
            {pkg.badge && <Badge tone="brand" className="px-3 py-1 text-[11px] font-semibold ring-0">{pkg.badge}</Badge>}
          </div>
          <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">{pkg.name}</h2>
        </div>
        <Menu
          items={[
            { label: 'Edit', icon: <Pencil />, onSelect: onEdit },
            ...(canDelete ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: onDelete }] : []),
          ]}
          trigger={<IconButton label={`Actions for ${pkg.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>}
        />
      </div>
      {pkg.description && <p className="mt-2 text-[13px] leading-5 text-slate-500">{pkg.description}</p>}
      <dl className="mt-5 grid grid-cols-2 gap-2.5 text-sm">
        <div className={`rounded-2xl px-4 py-3 ${th.tile}`}><dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Weekday</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{formatPaise(pkg.pricePaise)}</dd></div>
        <div className={`rounded-2xl px-4 py-3 ${th.tile}`}><dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Weekend</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{formatPaise(pkg.weekendPricePaise)}</dd></div>
      </dl>
      <ul className="mt-5 flex-1 space-y-2.5 text-[13.5px] text-slate-700">
        {packageItems(pkg).slice(0, 5).map((inc) => (
          <li key={inc} className="flex items-start gap-2.5"><span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${th.tick}`}><Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /></span>{inc}</li>
        ))}
        {packageItems(pkg).length > 5 && <li className="pl-7 text-xs text-slate-400">+{packageItems(pkg).length - 5} more</li>}
      </ul>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
        <Users className="h-3.5 w-3.5" aria-hidden="true" /> {pkg.includedGuests} guests ·{' '}
        {pkg.theatres.length ? pkg.theatres.map((t) => t.name).join(', ') : 'Every theatre'}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-200/60 pt-4">
        <Switch checked={pkg.isAvailable} disabled={setStatus.isPending} onChange={setActive} label="Active" />
        <Switch checked={pkg.isAvailable && pkg.showOnWebsite} disabled={setStatus.isPending || !pkg.isAvailable} onChange={setOnWebsite} label="On website" />
      </div>
    </Card>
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
        actions={<Can permission={PERMISSIONS.PACKAGES_CREATE}><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add package</Button></Can>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput className={PILL_SEARCH} value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name or inclusion" />
        <div className="w-40"><Select className={PILL_SELECT} aria-label="Tier" value={f.tier} onChange={(e) => setFilters({ tier: e.target.value })} placeholder="Any tier" options={TIER_OPTIONS.map(({ value, label }) => ({ value, label }))} /></div>
        <div className="w-40"><Select className={PILL_SELECT} aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
        {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
      </div>

      {query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : query.isLoading ? (
        <LoadingBlock />
      ) : packages.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PackageIcon className="h-5 w-5" />}
            title={hasFilters ? 'No packages match' : 'No packages yet'}
            action={hasFilters ? <Button variant="secondary" onClick={reset}>Clear filters</Button> : <Can permission={PERMISSIONS.PACKAGES_CREATE}><Button onClick={() => setEditing('new')}>Add package</Button></Can>}
          />
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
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
