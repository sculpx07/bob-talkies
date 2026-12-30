import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { Badge, Button, Card, CardHeader, DataTable, Pagination, StatusBadge, useToast, type Column } from '@/admin/components/ui'
import { occasionLabel } from '@/admin/constants/catalog'
import { BOOKING_STATUS_BADGE, isManualSource, onlineOffline } from '@/admin/features/bookings/constants'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate, formatDateTime } from '@/admin/lib/utils/date'
import { saveBlob } from '@/admin/lib/utils/download'
import { formatPaise } from '@/admin/lib/utils/money'
import { downloadOfferRedemptions, useOfferRedemptions } from '../api'
import type { Offer, OfferRedemption } from '../types'

const columns: Column<OfferRedemption>[] = [
  {
    key: 'bookingNumber',
    header: 'Booking',
    cell: (b) => (
      <div>
        <Link to={`/bookings/${b.id}`} className="font-medium text-violet-700 hover:underline">{b.bookingNumber}</Link>
        <p className="text-xs text-slate-500">{formatDateTime(b.createdAt)}</p>
      </div>
    ),
  },
  { key: 'customer', header: 'Customer', cell: (b) => <div><p className="text-slate-800">{b.customer.name}</p><p className="text-xs text-slate-500">{b.customer.mobile}</p></div> },
  { key: 'date', header: 'Celebration', hideOnMobile: true, cell: (b) => <div><p>{formatDate(b.date)}</p><p className="text-xs text-slate-500">{b.theatreName}{b.occasion ? ` · ${occasionLabel(b.occasion)}` : ''}</p></div> },
  {
    key: 'status',
    header: 'Status',
    cell: (b) => (
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge status={b.status} map={BOOKING_STATUS_BADGE} />
        {!b.coupon.counted && <Badge tone="neutral">Not counted</Badge>}
      </div>
    ),
  },
  { key: 'type', header: 'Booked', hideOnMobile: true, cell: (b) => (isManualSource(b.source) ? 'Offline' : 'Online') },
  { key: 'discount', header: 'Discount', align: 'right', cell: (b) => formatPaise(b.coupon.discountPaise ?? 0) },
  { key: 'total', header: 'Booking total', align: 'right', hideOnMobile: true, cell: (b) => formatPaise(b.totalPaise) },
]

/** Redemption report of one code: which bookings used it, the discount given and the revenue it came with. */
export function OfferRedemptions({ offer }: { offer: Offer }) {
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)
  const toast = useToast()
  const query = useOfferRedemptions(offer.id, page)
  const summary = query.data?.summary

  async function exportCsv() {
    setExporting(true)
    try {
      saveBlob(await downloadOfferRedemptions(offer.id), `bob-offer-${offer.code}-redemptions.csv`)
    } catch (err) {
      toast.error('Could not export', errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const stats: Array<[string, string]> = summary
    ? [
        ['Redemptions', offer.usageLimit ? `${summary.redemptions} of ${offer.usageLimit}` : String(summary.redemptions)],
        ['Online / offline', onlineOffline(summary.onlineRedemptions, summary.redemptions)],
        ['Discount given', formatPaise(summary.discountPaise)],
        ['Booking revenue', formatPaise(summary.revenuePaise)],
        ['Bookings that tried it', String(summary.bookings)],
      ]
    : []

  return (
    <Card>
      <CardHeader
        title="Redemptions"
        description="Bookings made with this code. A booking counts once it is confirmed; unpaid or failed attempts are listed as not counted."
        actions={
          <Button variant="secondary" size="sm" leftIcon={<Download className="h-4 w-4" />} loading={exporting} disabled={!summary?.bookings} onClick={exportCsv}>
            Export CSV
          </Button>
        }
      />
      {stats.length > 0 && (
        <dl className="grid grid-cols-2 gap-px border-b border-slate-100 bg-slate-100 sm:grid-cols-5">
          {stats.map(([label, value]) => (
            <div key={label} className="bg-white px-5 py-3">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-0.5 text-base font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <DataTable
        columns={columns}
        rows={query.data?.bookings}
        rowKey={(b) => b.id}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        skeletonRows={3}
        empty={<p className="px-5 py-8 text-center text-sm text-slate-500">No booking has used this code yet.</p>}
      />
      <Pagination pagination={query.data?.pagination} onPageChange={setPage} />
    </Card>
  )
}
