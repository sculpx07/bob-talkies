import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { RotateCcw, XCircle } from 'lucide-react'
import { Can } from '@/admin/auth/guards'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Card, ConfirmDialog, DataTable, EmptyState, ErrorState, LoadingBlock, Pagination, StatusBadge, useToast, type Column } from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatDateTime } from '@/admin/lib/utils/date'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useBroadcast, useBroadcastAction, useRecipients } from '../api'
import { audienceText, CHANNEL_LABELS, RECIPIENT_STATUS, STATUS } from '../labels'
import type { Recipient, RecipientStatus } from '../types'

const columns: Column<Recipient>[] = [
  { key: 'name', header: 'Customer', cell: (r) => <div><p className="font-medium text-slate-900">{r.name || 'No name'}</p><p className="text-xs text-slate-500">{r.to}</p></div> },
  { key: 'status', header: 'Status', cell: (r) => <div className="space-y-1"><StatusBadge status={r.shownStatus} map={RECIPIENT_STATUS} />{r.error && <p className="max-w-md text-xs text-slate-500">{r.error}</p>}</div> },
  { key: 'sentAt', header: 'Sent', hideOnMobile: true, cell: (r) => <span className="whitespace-nowrap text-xs">{r.sentAt ? formatDateTime(r.sentAt) : '—'}</span> },
]

/** Admin → Broadcasts → one broadcast: the message and what happened for each person. */
export default function BroadcastDetailPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const [f, setFilters] = useUrlFilters({ status: '', page: 1 })
  const broadcast = useBroadcast(id)
  const recipients = useRecipients(id, { page: f.page, status: f.status || undefined }, broadcast.data?.counts)
  const action = useBroadcastAction(id)
  const [cancelling, setCancelling] = useState(false)

  if (broadcast.error && !broadcast.data) return <ErrorState error={broadcast.error} retry={() => broadcast.refetch()} />
  const b = broadcast.data
  if (!b) return <LoadingBlock />

  const run = (what: 'cancel' | 'retry', done: string) => action.mutate(what, {
    onSuccess: () => { toast.success(done); setCancelling(false) },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const active = b.status !== 'done' && b.status !== 'cancelled'
  const tabs: { value: RecipientStatus | ''; label: string; count: number }[] = [
    { value: '', label: 'Everyone', count: b.counts.total },
    ...(Object.keys(RECIPIENT_STATUS) as RecipientStatus[]).map((s) => ({ value: s, label: RECIPIENT_STATUS[s].label, count: b.counts[s] })),
  ]

  return (
    <>
      <PageHeader
        title={b.name}
        description={`${CHANNEL_LABELS[b.channel]} to ${audienceText(b.audience)} · ${formatDateTime(b.scheduledAt)}`}
        actions={
          <Can permission={PERMISSIONS.BROADCASTS_SEND}>
            {active && <Button variant="secondary" leftIcon={<XCircle className="h-4 w-4" />} onClick={() => setCancelling(true)}>Cancel broadcast</Button>}
            {b.status === 'done' && b.counts.failed > 0 && <Button variant="secondary" leftIcon={<RotateCcw className="h-4 w-4" />} loading={action.isPending} onClick={() => run('retry', 'Trying again')}>Send again to failed</Button>}
          </Can>
        }
      />

      <Card className="mb-6 space-y-2 p-5 text-sm">
        <div className="flex items-center gap-3"><StatusBadge status={b.status} map={STATUS} />{b.error && <span className="text-red-600">{b.error}</span>}</div>
        {b.channel === 'whatsapp'
          ? <p className="text-slate-600">Template: <span className="font-medium text-slate-900">{b.ruleLabel}</span></p>
          : <><p className="font-medium text-slate-900">{b.subject}</p><p className="whitespace-pre-wrap break-words text-slate-600">{b.body}</p><p className="text-xs text-slate-500">Mail servers do not report delivery, so an email stays “Sent”.</p></>}
      </Card>

      <Card className="overflow-hidden">
        <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1 border-b border-slate-100 p-4">
          {tabs.map((t) => (
            <button key={t.value || 'all'} type="button" role="tab" aria-selected={f.status === t.value} onClick={() => setFilters({ status: t.value })}
              className={cn('focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium', f.status === t.value ? 'bg-violet-50 text-violet-700' : 'text-slate-600 hover:bg-slate-100')}>
              {t.label}<span className="text-xs text-slate-400">{t.count}</span>
            </button>
          ))}
        </div>
        <DataTable
          columns={columns}
          rows={recipients.data?.recipients}
          rowKey={(r) => r.id}
          loading={recipients.isLoading}
          error={recipients.error}
          onRetry={() => recipients.refetch()}
          empty={<EmptyState title={b.status === 'scheduled' ? 'The group is worked out when it starts' : 'Nobody here'} />}
        />
        <Pagination pagination={recipients.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>

      <ConfirmDialog open={cancelling} onOpenChange={setCancelling} title="Cancel this broadcast?" description="Everyone who has not been sent it yet is left out. Messages already sent cannot be taken back." confirmLabel="Cancel broadcast" cancelLabel="Keep it" tone="danger" loading={action.isPending} onConfirm={() => run('cancel', 'Broadcast cancelled')} />
    </>
  )
}
