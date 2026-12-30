import { useState } from 'react'
import { Badge, Card, CardHeader, DataTable, Input, type Column } from '@/admin/components/ui'
import { formatPaise } from '@/admin/lib/utils/money'
import { onlineOffline } from '@/admin/features/bookings/constants'
import { useLandingResults } from '../api'
import type { LandingResultRow } from '../types'

const columns: Column<LandingResultRow>[] = [
  {
    key: 'version',
    header: 'Version',
    cell: (r) => (
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Badge tone="brand">{r.key}</Badge>
          {r.label && <span className="text-sm text-slate-800">{r.label}</span>}
          {!r.isActive && <Badge tone="neutral">Off</Badge>}
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{r.headline}</p>
      </div>
    ),
  },
  { key: 'visitors', header: 'Visitors', align: 'right', cell: (r) => r.visitors },
  { key: 'enquiries', header: 'Enquiries', align: 'right', cell: (r) => <span>{r.enquiries} <span className="text-xs text-slate-500">({r.enquiryRate}%)</span></span> },
  { key: 'starts', header: 'Booking starts', align: 'right', hideOnMobile: true, cell: (r) => r.bookingStarts },
  { key: 'bookings', header: 'Bookings', align: 'right', cell: (r) => <span className="font-medium">{r.bookings} <span className="text-xs font-normal text-slate-500">({r.bookingRate}%)</span>{r.bookings > 0 && <span className="block whitespace-nowrap text-xs font-normal text-slate-500">{onlineOffline(r.onlineBookings, r.bookings)}</span>}</span> },
  { key: 'revenue', header: 'Booking value', align: 'right', hideOnMobile: true, cell: (r) => formatPaise(r.revenuePaise) },
]

/**
 * Results per version of a landing page (the A/B report): visitors, enquiries and confirmed
 * bookings, with each as a share of visitors. Counted by this website and backend, not by an
 * ad platform; visitors who declined cookies are not counted as visitors.
 */
export function LandingResultsCard({ pageId }: { pageId: string }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const query = useLandingResults(pageId, from, to)
  const totals = query.data?.totals

  return (
    <Card>
      <CardHeader
        title="Results"
        description="Each visitor keeps the version they first saw. Percentages are of visitors."
        actions={
          <div className="flex items-center gap-2">
            <Input type="date" aria-label="From" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="w-36" />
            <span className="text-sm text-slate-400">to</span>
            <Input type="date" aria-label="To" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="w-36" />
          </div>
        }
      />
      <DataTable
        columns={columns}
        rows={query.data?.variants}
        rowKey={(r) => r.key}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        skeletonRows={2}
        empty={<p className="px-5 py-8 text-center text-sm text-slate-500">No visits yet.</p>}
      />
      {totals && totals.visitors > 0 && (
        <p className="border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
          All versions: <span className="font-medium text-slate-900">{totals.visitors}</span> visitors, <span className="font-medium text-slate-900">{totals.enquiries}</span> enquiries,{' '}
          <span className="font-medium text-slate-900">{totals.bookings}</span> bookings ({onlineOffline(totals.onlineBookings, totals.bookings)}) worth <span className="font-medium text-slate-900">{formatPaise(totals.revenuePaise)}</span>.
        </p>
      )}
    </Card>
  )
}
