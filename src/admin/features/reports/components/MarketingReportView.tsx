import { useState } from 'react'
import { CalendarCheck, Download, IndianRupee, Megaphone, TrendingUp, Upload, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/admin/auth/AuthProvider'
import { Button, DataTable, Drawer, EmptyState, ErrorState, LoadingBlock, Select, type Column } from '@/admin/components/ui'
import { useToast } from '@/admin/components/ui'
import { PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate, formatDateTime } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { PERMISSIONS } from '@/admin/types/permissions'
import { onlineOffline } from '@/admin/features/bookings/constants'
import { CAMPAIGN_TYPE_LABELS, PLATFORM_LABELS, useExportMarketing, useMarketingDetails, useMarketingReport, type CampaignRow, type MarketingQuery } from '../marketing'
import { Card, CardBody, CardHeader, SOFT_FIELDS, StatCard } from './reportStyle'
import { AddonResults, MarketingSections } from './MarketingSections'
import { SpendUploadModal } from './SpendUploadModal'

export type MarketingFilters = Pick<MarketingQuery, 'platform' | 'type' | 'campaign' | 'occasion' | 'owner'>

const money = (paise: number | null) => (paise === null ? '—' : formatPaise(paise))
const roas = (value: number | null) => (value === null ? '—' : `${value}×`)
const campaignName = (row: CampaignRow) => row.campaign || '(no campaign name)'
const talkTime = (seconds: number) => (seconds >= 60 ? `${Math.floor(seconds / 60)} min ${seconds % 60} s` : `${seconds} s`)
const words = (slug: string) => slug.replace(/[-_]/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

const COLUMNS: Column<CampaignRow>[] = [
  { key: 'campaign', header: 'Campaign', cell: (r) => (<div><p className="font-medium text-slate-900">{campaignName(r)}</p><p className="text-xs text-slate-500">{PLATFORM_LABELS[r.platform]}{r.type !== 'none' && ` · ${CAMPAIGN_TYPE_LABELS[r.type] ?? r.type}`}</p></div>) },
  { key: 'sessions', header: 'Visits', align: 'right', hideOnMobile: true, cell: (r) => r.sessions ?? '—' },
  { key: 'leads', header: 'Leads', align: 'right', cell: (r) => r.leads },
  { key: 'qualified', header: 'Qualified', align: 'right', hideOnMobile: true, cell: (r) => r.qualifiedLeads },
  { key: 'bookings', header: 'Bookings', align: 'right', cell: (r) => (<div><p>{r.bookings}</p>{r.bookings > 0 && <p className="whitespace-nowrap text-xs text-slate-500">{onlineOffline(r.onlineBookings, r.bookings)}</p>}</div>) },
  { key: 'revenue', header: 'Revenue', align: 'right', cell: (r) => formatPaise(r.revenuePaise) },
  { key: 'spend', header: 'Ad spend', align: 'right', cell: (r) => money(r.spendPaise) },
  { key: 'addons', header: 'Add-ons', align: 'right', hideOnMobile: true, cell: (r) => (r.addonAttachRate === null ? '—' : `${r.addonAttachRate}%`) },
  { key: 'cpb', header: 'Per booking', align: 'right', hideOnMobile: true, cell: (r) => money(r.costPerBookingPaise) },
  { key: 'roas', header: 'Return', align: 'right', cell: (r) => roas(r.roas) },
]

/** The leads and bookings behind one row. */
function DetailsDrawer({ row, query, onClose }: { row: CampaignRow | null; query: MarketingQuery; onClose: () => void }) {
  const details = useMarketingDetails(row ? { ...query, platform: row.platform, campaign: row.campaignKey } : null)
  const d = details.data
  return (
    <Drawer open={row !== null} onOpenChange={(open) => !open && onClose()} title="Campaign leads, calls and bookings" className="w-[min(100vw,32rem)]">
      {row && (
        <div className="overflow-y-auto px-6 py-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{campaignName(row)}</h2>
              <p className="text-sm text-slate-500">{PLATFORM_LABELS[row.platform]}</p>
            </div>
            <Button variant="secondary" onClick={onClose}>Close</Button>
          </div>
          {details.error ? <ErrorState error={details.error} retry={() => details.refetch()} /> : !d ? <LoadingBlock /> : (
            <>
              {d.bookings && (
                <section className="mt-6">
                  <h3 className="text-sm font-semibold text-slate-900">Bookings ({d.bookingCount})</h3>
                  <ul className="mt-2 divide-y divide-slate-100">
                    {d.bookings.map((b) => (
                      <li key={b.id}>
                        <Link to={`/bookings/${b.id}`} className="focus-ring flex justify-between gap-3 rounded py-2 text-sm hover:bg-slate-50">
                          <span><span className="font-medium text-slate-900">{b.bookingNumber}</span> · {b.name}<br /><span className="text-xs text-slate-500">{formatDate(b.date)} · {b.theatreName} · {b.online ? 'Online' : 'Offline'}</span></span>
                          <span className="tabular-nums">{formatPaise(b.revenuePaise)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {d.calls && d.callCount > 0 && (
                <section className="mt-6">
                  <h3 className="text-sm font-semibold text-slate-900">Calls ({d.callCount})</h3>
                  <ul className="mt-2 divide-y divide-slate-100">
                    {d.calls.map((c) => (
                      <li key={c.id} className="flex justify-between gap-3 py-2 text-sm">
                        <span>{c.leadId ? <Link to={`/leads/${c.leadId}`} className="focus-ring rounded font-medium text-slate-900 hover:underline">{c.name}</Link> : 'Unknown caller'} · {c.mobile}<br /><span className="text-xs text-slate-500">{formatDateTime(c.startedAt)}</span></span>
                        <span className="text-right text-xs">{c.answered ? `Talked ${talkTime(c.durationSec)}` : c.reachedLater ? 'Missed, reached later' : <span className="text-red-600">Missed</span>}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {d.leads && (
                <section className="mt-6">
                  <h3 className="text-sm font-semibold text-slate-900">Leads ({d.leadCount})</h3>
                  <ul className="mt-2 divide-y divide-slate-100">
                    {d.leads.map((l) => (
                      <li key={l.id}>
                        <Link to={`/leads/${l.id}`} className="focus-ring block rounded py-2 text-sm hover:bg-slate-50">
                          <span className="font-medium text-slate-900">{l.name}</span> · {l.mobile}<br />
                          <span className="text-xs text-slate-500">{formatDate(l.createdAt.slice(0, 10))} · {words(l.status)}{l.owner && ` · ${l.owner}`}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </Drawer>
  )
}

/** Reports → Marketing: what each campaign cost and what it brought. */
export function MarketingReportView({ query, onChange, enabled }: {
  query: MarketingQuery
  onChange: (changes: MarketingFilters) => void
  enabled: boolean
}) {
  const toast = useToast()
  const { can } = useAuth()
  const report = useMarketingReport(query, enabled)
  const exporter = useExportMarketing()
  const [row, setRow] = useState<CampaignRow | null>(null)
  const [uploading, setUploading] = useState(false)
  const m = report.data

  if (report.error && !m) return <ErrorState error={report.error} retry={() => report.refetch()} />
  if (!m) return <LoadingBlock />

  const exportCsv = (kind: 'campaigns' | 'records') =>
    exporter.mutate({ ...query, kind }, { onSuccess: () => toast.success('Exported'), onError: (err) => toast.error(errorMessage(err)) })
  const t = m.totals
  const platforms = Object.entries(PLATFORM_LABELS).map(([value, label]) => ({ value, label }))
  const types = Object.entries(CAMPAIGN_TYPE_LABELS).map(([value, label]) => ({ value, label }))
  const select = (label: string, key: keyof MarketingFilters, all: string, options: { value: string; label: string }[]) => (
    <div className="w-48">
      <Select
        className={PILL_SELECT}
        aria-label={label}
        value={query[key] ?? ''}
        onChange={(e) => onChange({ [key]: e.target.value })}
        options={[{ value: '', label: all }, ...options]}
      />
    </div>
  )

  return (
    <div className={report.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
      <div className={`mb-8 flex flex-wrap items-center gap-4 ${SOFT_FIELDS}`}>
        {select('Platform', 'platform', 'All platforms', platforms)}
        {select('Campaign type', 'type', 'All campaign types', types)}
        {select('Campaign', 'campaign', 'All campaigns', m.options.campaigns)}
        {select('Occasion', 'occasion', 'All occasions', m.options.occasions.map((o) => ({ value: o, label: words(o) })))}
        {select('Lead owner', 'owner', 'All lead owners', m.options.owners.map((o) => ({ value: o, label: o })))}
        <div className="ml-auto flex flex-wrap gap-2">
          {can(PERMISSIONS.MARKETING_SPEND) && <Button variant="secondary" leftIcon={<Upload className="h-4 w-4" />} onClick={() => setUploading(true)}>Upload ad spend</Button>}
          {can(PERMISSIONS.MARKETING_EXPORT) && (
            <>
              <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => exportCsv('campaigns')} disabled={exporter.isPending}>Campaigns CSV</Button>
              <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => exportCsv('records')} disabled={exporter.isPending}>Leads & bookings CSV</Button>
            </>
          )}
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Leads" value={t.leads.toLocaleString('en-IN')} icon={<Users />} hint="Enquiries received, spam left out" />
        <StatCard label="Bookings" value={t.bookings.toLocaleString('en-IN')} icon={<CalendarCheck />} hint={`Confirmed in this period: ${onlineOffline(t.onlineBookings, t.bookings)}`} />
        <StatCard label="Revenue" value={formatPaise(t.revenuePaise)} icon={<IndianRupee />} tone="brand" hint={`${formatPaise(t.onlineRevenuePaise)} online · ${formatPaise(t.revenuePaise - t.onlineRevenuePaise)} offline. Minus refunds, GST included`} />
        <StatCard label="Ad spend" value={money(t.spendPaise)} icon={<Megaphone />} hint="From the uploaded files" />
        <StatCard label="Cost per booking" value={money(t.costPerBookingPaise)} icon={<CalendarCheck />} hint="Campaigns with spend only" />
        <StatCard label="Return on ad spend" value={roas(t.roas)} icon={<TrendingUp />} tone="success" hint="Revenue for each rupee spent" />
      </div>

      <MarketingSections t={t} />

      <Card>
        <CardHeader title="By campaign" description="Select a row to see its leads, calls and bookings." />
        <CardBody>
          <DataTable
            columns={COLUMNS}
            rows={m.rows}
            rowKey={(r) => `${r.platform}|${r.campaignKey}`}
            onRowClick={setRow}
            empty={<EmptyState title="No leads, bookings or spend in this period" />}
          />
        </CardBody>
      </Card>

      <AddonResults rows={m.addons} />

      <p className="mt-6 text-xs text-slate-500">
        As of {formatDateTime(m.generatedAt)}. {m.spendUpTo ? `Ad figures are uploaded up to ${formatDate(m.spendUpTo)}; Google and Meta can still correct the last few days.` : 'No ad figures uploaded yet.'}{' '}
        Each lead and booking counts under its latest campaign source. Visitors who declined cookies and phone bookings not linked to an enquiry show as having no source.
        {!m.spendShown && ' Ad figures, website visits and calls cannot be split by theatre, occasion or lead owner, so they are hidden while one of those is selected.'}
        {query.theatre && ' With a theatre selected, only leads that became a booking there are counted.'}
      </p>

      <DetailsDrawer row={row} query={query} onClose={() => setRow(null)} />
      <SpendUploadModal open={uploading} onOpenChange={setUploading} />
    </div>
  )
}
