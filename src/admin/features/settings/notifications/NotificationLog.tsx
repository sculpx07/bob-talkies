import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare, RotateCcw } from 'lucide-react'
import { Button, Card, CardBody, CardHeader, DataTable, SoftCard, SoftHeader, Pagination, StatusBadge, useToast, type Column } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime } from '@/admin/lib/utils/date'
import { useNotificationLog, useRetryNotification } from './api'
import { CHANNEL_ICONS, CHANNEL_LABELS, EVENT_LABELS, STATUS } from './labels'
import type { NotificationLogEntry } from './types'

/**
 * Messages sent (or not) for bookings. With `booking`, only that booking's messages
 * (its detail page); otherwise every booking, newest first (Settings → Notifications).
 */
export function NotificationLogTable({ booking, limit = 10 }: { booking?: string; limit?: number }) {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const query = useNotificationLog({ page, limit, ...(booking && { booking }) })
  const retry = useRetryNotification()

  const columns: Column<NotificationLogEntry>[] = [
    {
      key: 'message',
      header: 'Message',
      cell: (e) => {
        const Icon = CHANNEL_ICONS[e.channel]
        return (
          <span className="flex items-center gap-2">
            <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              <span className="font-medium text-slate-800">{EVENT_LABELS[e.event]}</span>
              <span className="block text-xs text-slate-500">{CHANNEL_LABELS[e.channel]} · {e.to || '—'}</span>
            </span>
          </span>
        )
      },
    },
    ...(!booking ? [{
      key: 'booking',
      header: 'Booking',
      hideOnMobile: true,
      cell: (e: NotificationLogEntry) => <Link to={`/bookings/${e.booking}`} className="text-violet-700 hover:underline">{e.bookingNumber}</Link>,
    }] : []),
    {
      key: 'status',
      header: 'Status',
      cell: (e) => (
        <span>
          <StatusBadge status={e.status} map={STATUS} />
          {e.error && <span className="mt-0.5 block max-w-xs text-xs text-slate-500">{e.error}</span>}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'When',
      hideOnMobile: true,
      cell: (e) => <span className="text-xs text-slate-500">{formatDateTime(e.sentAt ?? e.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (e) => (e.status === 'failed' || e.status === 'skipped') && (
        <Button
          size="sm"
          variant="ghost"
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          loading={retry.isPending && retry.variables === e.id}
          onClick={() => retry.mutate(e.id, {
            onSuccess: () => toast.success('Tried again', 'See the status in the list.'),
            onError: (err) => toast.error('Could not send it', errorMessage(err)),
          })}
        >
          Send again
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-3">
      <DataTable
        columns={columns}
        rows={query.data?.entries ?? []}
        rowKey={(e) => e.id}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        empty={<p className="py-6 text-center text-sm text-slate-500">{booking ? 'No messages for this booking yet.' : 'No messages sent yet.'}</p>}
        skeletonRows={3}
      />
      {(query.data?.pagination.totalPages ?? 0) > 1 && <Pagination pagination={query.data?.pagination} onPageChange={setPage} />}
    </div>
  )
}


/** The messages of one booking, as a short list for the side column of its page. */
export function BookingMessagesCard({ bookingId }: { bookingId: string }) {
  const query = useNotificationLog({ booking: bookingId, limit: 20 })
  const entries = query.data?.entries ?? []
  if (query.isLoading || query.error || !entries.length) return null // nothing worth a card
  return (
    <SoftCard>
      <SoftHeader icon={<MessageSquare />} tone="sky" title="Messages to the customer" description="Confirmation, payment, reminder and cancellation messages." />
      <div>
        <ul className="space-y-2 text-sm">
          {entries.map((e) => {
            const Icon = CHANNEL_ICONS[e.channel]
            return (
              <li key={e.id} className="flex items-start justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
                <span className="flex min-w-0 items-start gap-2">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="font-medium text-slate-800">{EVENT_LABELS[e.event]}</span>
                    <span className="block truncate text-xs text-slate-500">{CHANNEL_LABELS[e.channel]} · {formatDateTime(e.sentAt ?? e.createdAt)}</span>
                    {e.error && <span className="block text-xs text-slate-500">{e.error}</span>}
                  </span>
                </span>
                <StatusBadge status={e.status} map={STATUS} />
              </li>
            )
          })}
        </ul>
      </div>
    </SoftCard>
  )
}
