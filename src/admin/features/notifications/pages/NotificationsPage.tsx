import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BellOff, CheckCheck } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Card, EmptyState, ErrorState, Pagination, SegmentedControl, Select, Skeleton, useToast } from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { useMarkAllRead, useNotificationPreferences, useNotifications } from '../api'
import { eventLabel } from '../eventMeta'
import { NotificationItem } from '../components/NotificationItem'
import { NotificationPreferences } from '../components/NotificationPreferences'
import { SendTestMenu } from '../components/SendTestMenu'
import type { StaffEvent } from '../types'

const PAGE_SIZE = 20
const SETTINGS_ID = 'notification-settings'

/** Every notification of the signed-in person, with filters, and what they want to be told about. */
export default function NotificationsPage() {
  const toast = useToast()
  const [filters, setFilters] = useUrlFilters({ page: 1, view: 'all', event: '' })
  const [params] = useSearchParams()
  const list = useNotifications({
    page: filters.page,
    limit: PAGE_SIZE,
    unread: filters.view === 'unread',
    event: (filters.event || undefined) as StaffEvent | undefined,
  })
  const prefs = useNotificationPreferences()
  const markAll = useMarkAllRead()
  const unread = list.data?.unread ?? 0
  const items = list.data?.notifications ?? []
  const filtered = filters.view === 'unread' || Boolean(filters.event)

  // the bell's settings icon opens this page at the preferences
  useEffect(() => {
    if (params.get('settings')) document.getElementById(SETTINGS_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [params])

  const markAllRead = () =>
    markAll.mutate(undefined, {
      onSuccess: () => toast.success('All notifications marked as read'),
      onError: (err) => toast.error('Could not mark them as read', errorMessage(err)),
    })

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Bookings, payments, refunds and enquiries your role can see."
        actions={
          <>
            <SendTestMenu />
            <Button variant="secondary" leftIcon={<CheckCheck className="h-4 w-4" />} disabled={!unread} loading={markAll.isPending} onClick={markAllRead}>
              Mark all as read
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
            <SegmentedControl
              label="Show"
              value={filters.view as 'all' | 'unread'}
              onChange={(view) => setFilters({ view })}
              options={[{ value: 'all', label: 'All' }, { value: 'unread', label: unread ? `Unread (${unread})` : 'Unread' }]}
            />
            <Select
              aria-label="Type"
              className="w-52"
              value={filters.event}
              onChange={(e) => setFilters({ event: e.target.value })}
              placeholder="All types"
              options={(prefs.data ?? []).map((p) => ({ value: p.key, label: eventLabel(p.key) }))}
            />
          </div>

          {list.isPending ? (
            <div className="space-y-3 p-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : list.isError ? (
            <ErrorState error={list.error} retry={() => list.refetch()} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<BellOff className="h-5 w-5" />}
              title={filtered ? 'Nothing matches these filters' : 'No notifications yet'}
              description={filtered ? 'Try showing all notifications.' : 'When bookings, payments or refunds happen, they show up here.'}
              action={filtered ? <Button variant="secondary" size="sm" onClick={() => setFilters({ view: 'all', event: '' })}>Show all</Button> : undefined}
            />
          ) : (
            <div className={cn('divide-y divide-slate-100', list.isPlaceholderData && 'opacity-70')}>
              {items.map((n) => <NotificationItem key={n.id} notification={n} />)}
            </div>
          )}

          <Pagination pagination={list.data?.pagination} onPageChange={(page) => setFilters({ page })} />
        </Card>

        <div className="lg:col-span-1">
          <NotificationPreferences id={SETTINGS_ID} />
        </div>
      </div>
    </>
  )
}
