import { useState } from 'react'
import { BadgePercent, CalendarCheck, Download, IndianRupee, LineChart, Receipt, Ticket, Wallet } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Delta, TrendBars } from '@/admin/components/charts'
import { Button, ErrorState, LoadingBlock, SegmentedControl, SoftCard, SoftHeader, StatCard, useToast } from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { useExportBookings, useReportSummary } from '../api'
import { BreakdownCards } from '../components/BreakdownCards'
import { ReportFilters } from '../components/ReportFilters'
import { WebsiteReportView } from '../components/WebsiteReportView'
import type { DailyPoint } from '../types'
import { presetRange, rangeLabel, shortDate } from '../utils'

type Metric = 'revenuePaise' | 'collectedPaise' | 'bookings'
const METRICS: { value: Metric; label: string; title: string; description: string }[] = [
  { value: 'revenuePaise', label: 'Revenue', title: 'Revenue by celebration date', description: 'Value of sold bookings (confirmed, completed, no-show) on each day.' },
  { value: 'collectedPaise', label: 'Collected', title: 'Money received by day', description: 'Payments recorded on each day, whatever the booking date.' },
  { value: 'bookings', label: 'Bookings', title: 'Bookings by celebration date', description: 'Sold bookings on each day.' },
]

type View = 'sales' | 'website'
const VIEWS: { value: View; label: string }[] = [
  { value: 'sales', label: 'Sales' },
  { value: 'website', label: 'Website' },
]

/** Sales, occupancy, add-ons, offers and leads for any date range, with CSV export; and website traffic. */
export default function ReportsPage() {
  const toast = useToast()
  const initial = presetRange('last30')
  const [f, setFilters] = useUrlFilters({ preset: 'last30', from: initial.from, to: initial.to, theatre: '', view: 'sales' })
  const [metric, setMetric] = useState<Metric>('revenuePaise')
  const range = { from: f.from, to: f.to, ...(f.theatre && { theatre: f.theatre }) }
  const invalid = f.to < f.from
  const view: View = f.view === 'website' ? 'website' : 'sales'
  const query = useReportSummary(range, !invalid && view === 'sales')
  const exporter = useExportBookings()
  const s = query.data

  const exportCsv = () =>
    exporter.mutate(range, {
      onSuccess: () => toast.success('Bookings exported'),
      onError: (err) => toast.error(errorMessage(err)),
    })

  const m = METRICS.find((x) => x.value === metric)!
  const fmt = (v: number) => (metric === 'bookings' ? `${v} booking${v === 1 ? '' : 's'}` : formatPaise(v))
  const details = (d: DailyPoint) => (metric === 'bookings' ? formatPaise(d.revenuePaise) : `${d.bookings} booking${d.bookings === 1 ? '' : 's'}`)

  return (
    <>
      <PageHeader
        title="Reports"
        description={view === 'website'
          ? `Website traffic · ${rangeLabel(f.from, f.to)}`
          : s ? `${rangeLabel(s.range.from, s.range.to)} · compared with ${rangeLabel(s.previousRange.from, s.previousRange.to)}` : 'Sales, occupancy and leads.'}
        actions={
          <>
            <SegmentedControl label="Report" options={VIEWS} value={view} onChange={(v) => setFilters({ view: v })} />
            {view === 'sales' && (
              <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={exportCsv} loading={exporter.isPending} disabled={invalid}>
                Export bookings (CSV)
              </Button>
            )}
          </>
        }
      />

      <div className="mb-6">
        <ReportFilters value={f} onChange={setFilters} showTheatre={view === 'sales'} />
        {invalid && <p role="alert" className="mt-2 text-sm text-red-600">The end date must be on or after the start date.</p>}
      </div>

      {view === 'website' ? (
        <WebsiteReportView from={f.from} to={f.to} enabled={!invalid} />
      ) : query.error && !s ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : !s ? (
        <LoadingBlock />
      ) : (
        <div className={query.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Revenue booked" value={formatPaise(s.totals.revenuePaise)} icon={<IndianRupee />} tone="brand"
              hint={<Delta current={s.totals.revenuePaise} previous={s.previous.revenuePaise} />} />
            <StatCard label="Money collected" value={formatPaise(s.totals.collectedPaise)} icon={<Wallet />} tone="success"
              hint={<Delta current={s.totals.collectedPaise} previous={s.previous.collectedPaise} />} />
            <StatCard label="Bookings" value={s.totals.bookings} icon={<CalendarCheck />} tone="brand"
              hint={<Delta current={s.totals.bookings} previous={s.previous.bookings} />} />
            <StatCard label="Average booking value" value={formatPaise(s.totals.averageOrderPaise)} icon={<Receipt />} tone="success"
              hint={<Delta current={s.totals.averageOrderPaise} previous={s.previous.averageOrderPaise} />} />
            <StatCard label="Occupancy" value={`${s.totals.occupancy}%`} icon={<Ticket />} tone="warning"
              hint={`${s.totals.bookings} of ${s.totals.sellableSlots} open slots sold`} />
            <StatCard label="Cancellations" value={`${s.totals.cancellationRate}%`} icon={<BadgePercent />} tone={s.totals.cancellationRate > 15 ? 'warning' : 'neutral'}
              hint={<><span className="mr-1">{s.totals.cancelled} cancelled · {s.totals.noShows} no-show ·</span><Delta current={s.totals.cancellationRate} previous={s.previous.cancellationRate} lowerIsBetter points /></>} />
          </div>

          <SoftCard className="mb-6">
            <SoftHeader
              icon={<LineChart />}
              tone="violet"
              title={m.title}
              description={m.description}
              actions={<SegmentedControl label="Chart shows" options={METRICS} value={metric} onChange={setMetric} />}
            />
            <TrendBars
              ariaLabel={`${m.title}, ${rangeLabel(s.range.from, s.range.to)}`}
              format={fmt}
              points={s.daily.map((d) => ({ label: shortDate(d.date), value: d[metric], details: <>{formatDate(d.date)}<br />{details(d)}</> }))}
            />
            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([
                ['Still to collect', formatPaise(s.totals.outstandingPaise)],
                ['Discounts given', formatPaise(s.totals.discountPaise)],
                ['GST in revenue', formatPaise(s.totals.gstPaise)],
                ['Guests hosted', s.totals.guests],
              ] as const).map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
                  <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-[#0f172b] dark:text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </SoftCard>

          <BreakdownCards s={s} />
          <p className="mt-6 text-xs text-slate-500">
            Revenue counts confirmed, completed and no-show bookings by their celebration date. Occupancy uses today's slot setup and skips blocked dates.
          </p>
        </div>
      )}
    </>
  )
}
