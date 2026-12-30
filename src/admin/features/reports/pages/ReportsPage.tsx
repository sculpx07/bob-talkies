import { useState } from 'react'
import { BadgePercent, CalendarCheck, Download, IndianRupee, Receipt, Ticket, Wallet } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS, type Permission } from '@/admin/types/permissions'
import { Delta } from '@/admin/components/charts'
import { Card, CardBody, CardHeader, REPORT_CARDS, RevenueChart, SOFT_FIELDS, StatCard } from '../components/reportStyle'
import { Button, ErrorState, LoadingBlock, SegmentedControl, useToast } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { useExportBookingReport, useExportBookings, useReportSummary } from '../api'
import { onlineOffline } from '@/admin/features/bookings/constants'
import { BookingReportView } from '../components/BookingReportView'
import { BreakdownCards } from '../components/BreakdownCards'
import { OnlineOfflineCard } from '../components/OnlineOfflineCard'
import { ReportFilters } from '../components/ReportFilters'
import { MarketingReportView } from '../components/MarketingReportView'
import { WebsiteReportView } from '../components/WebsiteReportView'
import type { BookingType, DailyPoint } from '../types'
import { presetRange, rangeLabel, shortDate } from '../utils'



type Metric = 'revenuePaise' | 'collectedPaise' | 'bookings'
const METRICS: { value: Metric; label: string; title: string; description: string }[] = [
  { value: 'revenuePaise', label: 'Revenue', title: 'Revenue by celebration date', description: 'Value of sold bookings (confirmed, completed, no-show) on each day.' },
  { value: 'collectedPaise', label: 'Collected', title: 'Money received by day', description: 'Payments recorded on each day, whatever the booking date.' },
  { value: 'bookings', label: 'Bookings', title: 'Bookings by celebration date', description: 'Sold bookings on each day.' },
]

type View = 'sales' | 'bookings' | 'website' | 'marketing'
/** the tabs, and the permission each one needs */
const VIEWS: { value: View; label: string; permission: Permission }[] = [
  { value: 'sales', label: 'Sales', permission: PERMISSIONS.REPORTS_VIEW },
  { value: 'bookings', label: 'Bookings', permission: PERMISSIONS.REPORTS_VIEW },
  { value: 'website', label: 'Website', permission: PERMISSIONS.REPORTS_VIEW },
  { value: 'marketing', label: 'Marketing', permission: PERMISSIONS.MARKETING_VIEW },
]

/** Sales, occupancy, add-ons, offers and leads for any date range, with CSV export; website traffic; and campaign results. */
export default function ReportsPage() {
  const toast = useToast()
  const { can } = useAuth()
  const views = VIEWS.filter((v) => can(v.permission))
  const initial = presetRange('last30')
  const [f, setFilters] = useUrlFilters({ preset: 'last30', from: initial.from, to: initial.to, theatre: '', view: 'sales', platform: '', type: '', campaign: '', occasion: '', owner: '', bookingType: '', dateBy: 'event' })
  const [metric, setMetric] = useState<Metric>('revenuePaise')
  const range = { from: f.from, to: f.to, ...(f.theatre && { theatre: f.theatre }) }
  const bookingType: BookingType | undefined = f.bookingType === 'online' || f.bookingType === 'offline' ? f.bookingType : undefined
  const salesRange = { ...range, type: bookingType }
  const invalid = f.to < f.from
  // the page needs one of the permissions, so there is always a first tab
  const { value: view } = views.find((v) => v.value === f.view) ?? views[0]
  const marketingQuery = { ...range, platform: f.platform || undefined, type: f.type || undefined, campaign: f.campaign || undefined, occasion: f.occasion || undefined, owner: f.owner || undefined }
  const query = useReportSummary(salesRange, !invalid && view === 'sales')
  const exporter = useExportBookings()
  const excel = useExportBookingReport()
  const bookingQuery = { ...salesRange, dateBy: f.dateBy === 'booked' ? ('booked' as const) : ('event' as const) }
  const s = query.data

  const exportCsv = () =>
    exporter.mutate(salesRange, {
      onSuccess: () => toast.success('Bookings exported'),
      onError: (err) => toast.error(errorMessage(err)),
    })

  const exportExcel = () =>
    excel.mutate(bookingQuery, {
      onSuccess: () => toast.success('Booking report downloaded'),
      onError: (err) => toast.error(errorMessage(err)),
    })

  const m = METRICS.find((x) => x.value === metric)!
  const fmt = (v: number) => (metric === 'bookings' ? `${v} booking${v === 1 ? '' : 's'}` : formatPaise(v))
  const details = (d: DailyPoint) => (
    <>
      {metric === 'bookings' ? formatPaise(d.revenuePaise) : `${d.bookings} booking${d.bookings === 1 ? '' : 's'}`}
      {d.bookings > 0 && <><br />{onlineOffline(d.onlineBookings, d.bookings)}</>}
    </>
  )

  return (
    <>
      <PageHeader
        title="Reports"
        description={view === 'marketing'
          ? `Campaign results · ${rangeLabel(f.from, f.to)}`
          : view === 'bookings'
          ? `Booking report · ${rangeLabel(f.from, f.to)}`
          : view === 'website'
          ? `Website traffic · ${rangeLabel(f.from, f.to)}`
          : s ? `${rangeLabel(s.range.from, s.range.to)} · compared with ${rangeLabel(s.previousRange.from, s.previousRange.to)}` : 'Sales, occupancy and leads.'}
        actions={
          <>
            {views.length > 1 && <SegmentedControl label="Report" options={views} value={view} onChange={(v) => setFilters({ view: v })} />}
            {view === 'bookings' && can(PERMISSIONS.REPORTS_EXPORT) && (
              <Button className="!rounded-full px-5" leftIcon={<Download className="h-4 w-4" />} onClick={exportExcel} loading={excel.isPending} disabled={invalid}>
                Download Excel
              </Button>
            )}
            {view === 'sales' && can(PERMISSIONS.REPORTS_EXPORT) && (
              <Button variant="secondary" className="!rounded-full border-slate-200 px-5" leftIcon={<Download className="h-4 w-4" />} onClick={exportCsv} loading={exporter.isPending} disabled={invalid}>
                Export bookings (CSV)
              </Button>
            )}
          </>
        }
      />

      <Card className="mb-8 !border-0 !bg-transparent !shadow-none">
        <CardBody className={cn('px-0 py-0', SOFT_FIELDS)}>
          <ReportFilters value={f} onChange={setFilters} showTheatre={view !== 'website'} showBookingType={view === 'sales' || view === 'bookings'} />
          {invalid && <p role="alert" className="mt-2 text-sm text-red-600">The end date must be on or after the start date.</p>}
        </CardBody>
      </Card>

      {view === 'marketing' ? (
        <MarketingReportView query={marketingQuery} onChange={setFilters} enabled={!invalid} />
      ) : view === 'bookings' ? (
        <BookingReportView query={bookingQuery} onDateBy={(dateBy) => setFilters({ dateBy })} enabled={!invalid} />
      ) : view === 'website' ? (
        <WebsiteReportView from={f.from} to={f.to} enabled={!invalid} />
      ) : query.error && !s ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : !s ? (
        <LoadingBlock />
      ) : (
        <div className={query.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
          <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Revenue booked" value={formatPaise(s.totals.revenuePaise)} icon={<IndianRupee />} tone="brand"
              hint={<Delta current={s.totals.revenuePaise} previous={s.previous.revenuePaise} />} />
            <StatCard label="Money collected" value={formatPaise(s.totals.collectedPaise)} icon={<Wallet />} tone="success"
              hint={<Delta current={s.totals.collectedPaise} previous={s.previous.collectedPaise} />} />
            <StatCard label="Bookings" value={s.totals.bookings} icon={<CalendarCheck />}
              hint={<>{!s.range.type && <span className="mr-1">{onlineOffline(s.byType.online.bookings, s.totals.bookings)} ·</span>}<Delta current={s.totals.bookings} previous={s.previous.bookings} /></>} />
            <StatCard label="Average booking value" value={formatPaise(s.totals.averageOrderPaise)} icon={<Receipt />}
              hint={<Delta current={s.totals.averageOrderPaise} previous={s.previous.averageOrderPaise} />} />
            <StatCard label="Occupancy" value={`${s.totals.occupancy}%`} icon={<Ticket />}
              hint={`${s.totals.bookings} of ${s.totals.sellableSlots} open slots sold${s.range.type ? ` ${s.range.type}` : ''}`} />
            <StatCard label="Cancellations" value={`${s.totals.cancellationRate}%`} icon={<BadgePercent />} tone={s.totals.cancellationRate > 15 ? 'warning' : 'neutral'}
              hint={<><span className="mr-1">{s.totals.cancelled} cancelled · {s.totals.noShows} no-show ·</span><Delta current={s.totals.cancellationRate} previous={s.previous.cancellationRate} lowerIsBetter points /></>} />
          </div>

          <OnlineOfflineCard byType={s.byType} />

          <Card className="mb-8">
            <CardHeader
              title={m.title}
              description={m.description}
              actions={<SegmentedControl label="Chart shows" options={METRICS} value={metric} onChange={setMetric} />}
            />
            <CardBody>
              <RevenueChart
                height={176}
                ariaLabel={`${m.title}, ${rangeLabel(s.range.from, s.range.to)}`}
                format={fmt}
                points={s.daily.map((d) => ({ label: shortDate(d.date), value: d[metric], details: <>{formatDate(d.date)}<br />{details(d)}</> }))}
              />
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-4">
                {([
                  ['Still to collect', formatPaise(s.totals.outstandingPaise)],
                  ['Discounts given', formatPaise(s.totals.discountPaise)],
                  ['GST in revenue', formatPaise(s.totals.gstPaise)],
                  ['Guests hosted', s.totals.guests],
                ] as const).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardBody>
          </Card>

          <div className={REPORT_CARDS}>
            <BreakdownCards s={s} />
          </div>
          <p className="mt-6 text-xs text-slate-500">
            Revenue counts confirmed, completed and no-show bookings by their celebration date. Occupancy uses today's slot setup and skips blocked dates.
            {s.range.type && ` Only ${s.range.type} bookings are counted here; the online and offline card and the leads always show everything.`}
          </p>
        </div>
      )}
    </>
  )
}
