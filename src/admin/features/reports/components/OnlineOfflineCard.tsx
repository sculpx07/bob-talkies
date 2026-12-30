import { formatPaise } from '@/admin/lib/utils/money'
import type { BookingType, ReportSummary, TypeTotals } from '../types'
import { Card, CardBody, CardHeader } from './reportStyle'

const ROWS: { type: BookingType; label: string; hint: string }[] = [
  { type: 'online', label: 'Online', hint: 'Booked by the customer on the website' },
  { type: 'offline', label: 'Offline', hint: 'Added by staff: calls, walk-ins, WhatsApp and the rest' },
]

const COLUMNS: { label: string; value: (t: TypeTotals) => string | number }[] = [
  { label: 'Bookings', value: (t) => t.bookings },
  { label: 'Revenue', value: (t) => formatPaise(t.revenuePaise) },
  { label: 'Money collected', value: (t) => formatPaise(t.collectedPaise) },
  { label: 'Average booking', value: (t) => formatPaise(t.averageOrderPaise) },
  { label: 'Still to collect', value: (t) => formatPaise(t.outstandingPaise) },
  { label: 'Guests', value: (t) => t.guests },
  { label: 'Cancelled', value: (t) => t.cancelled },
]

/** Website bookings and the ones staff added, side by side. */
export function OnlineOfflineCard({ byType }: { byType: ReportSummary['byType'] }) {
  return (
    <Card className="mb-8">
      <CardHeader title="Online and offline bookings" description="Online bookings are made on the website. Money collected includes what was paid at the venue later." />
      <CardBody>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500">
                <th scope="col" className="py-2 pr-4 text-left font-medium">Type</th>
                {COLUMNS.map((c) => <th key={c.label} scope="col" className="px-4 py-2 text-right font-medium last:pr-0">{c.label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ROWS.map((row) => (
                <tr key={row.type}>
                  <th scope="row" className="py-3 pr-4 text-left font-medium text-slate-900">{row.label}<span className="block text-xs font-normal text-slate-500">{row.hint}</span></th>
                  {COLUMNS.map((c) => <td key={c.label} className="px-4 py-3 text-right font-medium tabular-nums text-slate-900 last:pr-0">{c.value(byType[row.type])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  )
}
