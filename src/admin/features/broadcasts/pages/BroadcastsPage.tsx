import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Send } from 'lucide-react'
import { Can } from '@/admin/auth/guards'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Card, DataTable, EmptyState, Pagination, StatusBadge, type Column } from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { formatDateTime } from '@/admin/lib/utils/date'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useBroadcasts } from '../api'
import { NewBroadcastModal } from '../components/NewBroadcastModal'
import { audienceText, CHANNEL_LABELS, STATUS } from '../labels'
import type { Broadcast } from '../types'

const columns: Column<Broadcast>[] = [
  { key: 'name', header: 'Broadcast', cell: (b) => <div><p className="font-medium text-slate-900">{b.name}</p><p className="text-xs text-slate-500">{CHANNEL_LABELS[b.channel]} · {audienceText(b.audience)}</p></div> },
  { key: 'when', header: 'When', hideOnMobile: true, cell: (b) => <div className="text-xs"><p>{formatDateTime(b.scheduledAt)}</p>{b.createdBy && <p className="text-slate-500">by {b.createdBy.name}</p>}</div> },
  { key: 'status', header: 'Status', cell: (b) => <StatusBadge status={b.status} map={STATUS} /> },
  { key: 'total', header: 'People', align: 'right', cell: (b) => (b.status === 'scheduled' ? '—' : b.counts.total) },
  { key: 'sent', header: 'Sent', align: 'right', hideOnMobile: true, cell: (b) => b.counts.sent + b.counts.delivered + b.counts.read },
  { key: 'delivered', header: 'Delivered', align: 'right', hideOnMobile: true, cell: (b) => (b.channel === 'email' ? '—' : b.counts.delivered + b.counts.read) },
  { key: 'failed', header: 'Failed', align: 'right', cell: (b) => <span className={b.counts.failed ? 'font-medium text-red-600' : undefined}>{b.counts.failed}</span> },
]

/** Admin → Broadcasts */
export default function BroadcastsPage() {
  const navigate = useNavigate()
  const [f, setFilters] = useUrlFilters({ page: 1 })
  const query = useBroadcasts(f.page)
  const [creating, setCreating] = useState(false)

  return (
    <>
      <PageHeader
        title="Broadcasts"
        description="Send a WhatsApp or email message to a group of customers, and see who got it."
        actions={<Can permission={PERMISSIONS.BROADCASTS_SEND}><Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>New broadcast</Button></Can>}
      />
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={query.data?.broadcasts}
          rowKey={(b) => b.id}
          loading={query.isLoading}
          error={query.error}
          onRetry={() => query.refetch()}
          onRowClick={(b) => navigate(`/broadcasts/${b.id}`)}
          empty={<EmptyState icon={<Send className="h-5 w-5" />} title="No broadcasts yet" description="For example, an offer to everyone who left a booking unfinished in the last 7 days." />}
        />
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>
      <NewBroadcastModal open={creating} onOpenChange={setCreating} />
    </>
  )
}
