import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, ShoppingCart } from 'lucide-react'
import { Can } from '@/admin/auth/guards'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Button, Card, DataTable, EmptyState, Input, Pagination, SearchInput, Select, StatusBadge, useToast, type BadgeTone, type Column,
} from '@/admin/components/ui'
import { occasionLabel } from '@/admin/constants/catalog'
import { presetRange } from '@/admin/features/reports/utils'
import { TheatreSelect } from '@/admin/features/theatres/components/TheatreSelect'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate, formatDateTime, timeAgo } from '@/admin/lib/utils/date'
import { saveBlob } from '@/admin/lib/utils/download'
import { PERMISSIONS } from '@/admin/types/permissions'
import { downloadAbandonedCsv, useAbandonedBookings } from '../api'
import type { AbandonedRecord, AbandonedStatus } from '../types'

const STATUS: Record<AbandonedStatus, { label: string; tone: BadgeTone }> = {
  abandoned: { label: 'Abandoned', tone: 'warning' },
  payment_failed: { label: 'Payment failed', tone: 'danger' },
  payment_pending: { label: 'Payment pending', tone: 'info' },
  confirmed: { label: 'Confirmed', tone: 'success' },
}

/** The website's booking step numbers (bob-admin constants/abandonedBooking.js). */
const STEP_OPTIONS = [
  ['0', 'Occasion'], ['1', 'Guests'], ['2', 'Date'], ['3', 'Theatre & slot'], ['4', 'Basic details'], ['6', 'Cake'], ['7', 'Add-ons'], ['8', 'Food'], ['9', 'Payment'],
].map(([value, label]) => ({ value, label }))

/** "music-experiences" -> "Music experiences" for occasions not in the fixed list. */
const occasionName = (slug: string) => {
  const label = occasionLabel(slug)
  return label === slug ? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ') : label
}

const dash = <span className="text-slate-400">—</span>

const columns: Column<AbandonedRecord>[] = [
  {
    key: 'customer',
    header: 'Customer',
    cell: (r) => (
      <div className="min-w-0">
        <p className="font-medium text-slate-900">{r.name || 'No name yet'}</p>
        {r.mobile && (r.mobile.length === 10
          ? <p className="text-xs text-slate-500"><a className="hover:underline" href={`tel:+91${r.mobile}`}>{r.mobile}</a> · <a className="text-emerald-700 hover:underline" href={`https://wa.me/91${r.mobile}`} target="_blank" rel="noreferrer">WhatsApp</a></p>
          : <p className="text-xs text-slate-500">{r.mobile} (incomplete)</p>)}
        {r.email && <p className="text-xs text-slate-500">{r.email}</p>}
      </div>
    ),
  },
  {
    key: 'wanted',
    header: 'Wanted',
    cell: (r) => {
      const who = [r.occasion && occasionName(r.occasion), r.guests && `${r.guests} guests`, r.kids ? `${r.kids} kids under 5` : ''].filter(Boolean).join(' · ')
      const when = [r.date && formatDate(r.date), r.slot].filter(Boolean).join(' · ')
      return (
        <div className="text-xs text-slate-600">
          <p className="text-sm text-slate-800">{r.theatreName || 'No theatre yet'}</p>
          {when && <p>{when}</p>}
          {who && <p>{who}</p>}
        </div>
      )
    },
  },
  { key: 'step', header: 'Got to', hideOnMobile: true, cell: (r) => <span className="whitespace-nowrap text-xs">{r.stepLabel}</span> },
  {
    key: 'status',
    header: 'Status',
    cell: (r) => (
      <div className="space-y-1">
        <StatusBadge status={r.status} map={STATUS} />
        {r.booking && <p><Link to={`/bookings/${r.booking.id}`} className="text-xs font-medium text-violet-700 hover:underline">{r.booking.bookingNumber}</Link></p>}
      </div>
    ),
  },
  {
    key: 'elapsed',
    header: 'Since abandoned',
    cell: (r) => (r.status === 'confirmed' ? dash : (
      <div className="whitespace-nowrap text-xs">
        <p className="text-slate-700">{timeAgo(r.lastActivityAt)}</p>
        <p className="text-slate-400">{formatDateTime(r.lastActivityAt)}</p>
        {r.attempts > 1 && <p className="text-slate-400">{r.attempts} attempts</p>}
      </div>
    )),
  },
  {
    key: 'source',
    header: 'Source',
    hideOnMobile: true,
    cell: (r) => {
      const utm = [r.utmSource, r.utmMedium, r.utmCampaign].filter(Boolean).join(' / ')
      return utm ? <span className="text-xs text-slate-600">{utm}</span> : dash
    },
  },
]

/** Website booking forms left unfinished. Filters live in the URL. */
export default function AbandonedBookingsPage() {
  const toast = useToast()
  const [exporting, setExporting] = useState(false)
  const range = presetRange('last30')
  const [f, setFilters, reset] = useUrlFilters({ page: 1, from: range.from, to: range.to, status: '', theatre: '', occasion: '', step: '', search: '' })

  const filters = {
    from: f.from,
    to: f.to,
    theatre: f.theatre || undefined,
    occasion: f.occasion || undefined,
    step: f.step || undefined,
    status: f.status || undefined,
    search: f.search || undefined,
  }
  const query = useAbandonedBookings({ ...filters, page: f.page, limit: 25 })

  const counts = query.data?.counts
  const tabs = [
    { value: '', label: 'All', count: counts && Object.values(counts).reduce((a, b) => a + b, 0) },
    ...(Object.keys(STATUS) as AbandonedStatus[]).map((s) => ({ value: s, label: STATUS[s].label, count: counts?.[s] })),
  ]
  const hasFilters = Boolean(f.status || f.theatre || f.occasion || f.step || f.search || f.from !== range.from || f.to !== range.to)

  async function exportCsv() {
    setExporting(true)
    try {
      saveBlob(await downloadAbandonedCsv(filters), `bob-abandoned-bookings-${f.from}-to-${f.to}.csv`)
    } catch (err) {
      toast.error('Could not export', errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Abandoned bookings"
        description="Website booking forms that visitors started, and how far each one got."
        actions={<Can permission={PERMISSIONS.ABANDONED_EXPORT}><Button variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={exportCsv} loading={exporting}>Export CSV</Button></Can>}
      />

      <Card className="overflow-hidden">
        <div className="space-y-3 border-b border-slate-100 p-4">
          <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1">
            {tabs.map((t) => (
              <button key={t.value || 'all'} type="button" role="tab" aria-selected={f.status === t.value} onClick={() => setFilters({ status: t.value })}
                className={cn('focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium', f.status === t.value ? 'bg-violet-50 text-violet-700' : 'text-slate-600 hover:bg-slate-100')}>
                {t.label}{t.count !== undefined && <span className="text-xs text-slate-400">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name, mobile or email" />
            <Input aria-label="From" type="date" className="w-40" value={f.from} max={f.to} onChange={(e) => e.target.value && setFilters({ from: e.target.value })} />
            <Input aria-label="To" type="date" className="w-40" value={f.to} min={f.from} onChange={(e) => e.target.value && setFilters({ to: e.target.value })} />
            <div className="w-44"><TheatreSelect value={f.theatre} onChange={(theatre) => setFilters({ theatre })} allLabel="All theatres" /></div>
            <div className="w-40"><Select aria-label="Occasion" value={f.occasion} onChange={(e) => setFilters({ occasion: e.target.value })} placeholder="Any occasion" options={(query.data?.occasions ?? []).map((value) => ({ value, label: occasionName(value) }))} /></div>
            <div className="w-40"><Select aria-label="Drop-off step" value={f.step} onChange={(e) => setFilters({ step: e.target.value })} placeholder="Any step" options={STEP_OPTIONS} /></div>
            {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={query.data?.records}
          rowKey={(r) => r.id}
          loading={query.isLoading || query.isPlaceholderData}
          error={query.error}
          onRetry={() => query.refetch()}
          empty={<EmptyState icon={<ShoppingCart className="h-5 w-5" />} title="No booking forms here" description={hasFilters ? 'Try a wider period or fewer filters.' : 'Unfinished website bookings appear here automatically.'} />}
        />
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>
    </>
  )
}
