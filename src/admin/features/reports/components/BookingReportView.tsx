import { CalendarCheck, Clock, IndianRupee, XCircle } from 'lucide-react'
import { ErrorState, LoadingBlock, SegmentedControl } from '@/admin/components/ui'
import { formatPaise } from '@/admin/lib/utils/money'
import { onlineOffline } from '@/admin/features/bookings/constants'
import { useBookingReport } from '../api'
import type { BookingReportQuery, ReportTable } from '../types'
import { Card, CardBody, CardHeader, StatCard } from './reportStyle'
import { ReportTables } from './ReportTables'

const DATE_BY: { value: BookingReportQuery['dateBy']; label: string }[] = [
  { value: 'event', label: 'Event date' },
  { value: 'booked', label: 'Booking date' },
]

/** Bookings, bill amount and money received of one result ("Converted (sold)", "On hold", "Lost") in the summary table. */
function resultTotals(summary: ReportTable | undefined, result: string) {
  const rows = summary?.rows.filter((r) => r[0] === result) ?? []
  const add = (header: string) => {
    const i = summary?.columns.findIndex((c) => c.header === header) ?? -1
    return rows.reduce((sum, r) => sum + Number(r[i] ?? 0), 0)
  }
  const money = (header: string) => formatPaise(Math.round(add(header)) * 100) // whole rupees on the cards
  return { bookings: add('Bookings'), bill: money('Bill amount'), received: money('Received') }
}

/** "5 online · 3 offline" from one column of the "Online and offline" table. */
function splitOf(types: ReportTable | undefined, header: string) {
  const i = types?.columns.findIndex((c) => c.header === header) ?? -1
  const of = (name: string) => Number(types?.rows.find((r) => r[0] === name)?.[i] ?? 0)
  return onlineOffline(of('Online'), of('Online') + of('Offline'))
}

/** Reports → Bookings: converted, on hold and lost, the bill of every booking, slots per theatre and payments. */
export function BookingReportView({ query, onDateBy, enabled }: { query: BookingReportQuery; onDateBy: (dateBy: BookingReportQuery['dateBy']) => void; enabled: boolean }) {
  const report = useBookingReport(query, enabled)
  if (report.error && !report.data) return <ErrorState error={report.error} retry={() => report.refetch()} />
  if (!report.data) return <LoadingBlock />

  const summary = report.data.tables.find((t) => t.key === 'summary')
  const types = report.data.tables.find((t) => t.key === 'types')
  const converted = resultTotals(summary, 'Converted (sold)')
  const held = resultTotals(summary, 'On hold')
  const lost = resultTotals(summary, 'Lost')
  const count = (n: number) => `${n} booking${n === 1 ? '' : 's'}`
  return (
    <div className={report.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Converted" value={converted.bill} hint={`${count(converted.bookings)} · ${splitOf(types, 'Converted')}`} icon={<CalendarCheck />} tone="success" />
        <StatCard label="Received" value={converted.received} hint="On converted bookings" icon={<IndianRupee />} tone="brand" />
        <StatCard label="On hold" value={held.bill} hint={`${count(held.bookings)} · ${splitOf(types, 'On hold')}`} icon={<Clock />} tone="warning" />
        <StatCard label="Lost" value={lost.bill} hint={`${count(lost.bookings)} · ${splitOf(types, 'Lost')}`} icon={<XCircle />} tone="danger" />
      </div>
      <Card>
        <CardHeader
          title="Booking report"
          description="Download Excel gives one sheet for each of these tables."
          actions={<SegmentedControl label="Dates are the" options={DATE_BY} value={query.dateBy} onChange={onDateBy} />}
        />
        <CardBody><ReportTables tables={report.data.tables} /></CardBody>
      </Card>
    </div>
  )
}
