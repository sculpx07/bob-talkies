import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as Popover from '@radix-ui/react-popover'
import { Bell, CheckCheck, Settings2 } from 'lucide-react'
import { ErrorState, IconButton, SegmentedControl, Skeleton } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import { useMarkAllRead, useNotifications, useUnreadCount } from '../api'
import { NotificationItem } from './NotificationItem'

/** How many notifications the dropdown shows; the rest are on the Notifications page. */
const BELL_LIMIT = 8

type View = 'all' | 'unread'

/** The bell in the top bar: unread badge, newest notifications, mark all read. */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<View>('all')
  const { data: unread = 0 } = useUnreadCount()
  const list = useNotifications({ page: 1, limit: BELL_LIMIT, unread: view === 'unread' }, { enabled: open })
  const markAll = useMarkAllRead()
  const items = list.data?.notifications ?? []
  const close = () => setOpen(false)
  const badge = unread > 99 ? '99+' : String(unread)

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <IconButton label={unread ? `Notifications, ${unread} unread` : 'Notifications'} className="relative">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-red-500 px-1 text-[0.625rem] font-semibold leading-none text-white ring-2 ring-white">
              {badge}
            </span>
          )}
        </IconButton>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 flex max-h-[min(36rem,calc(100vh-5rem))] w-[min(calc(100vw-1.5rem),24rem)] flex-col overflow-hidden rounded-[28px] border-0 bg-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] ring-1 ring-slate-100 data-[state=open]:animate-fade-in"
        >
          <div className="flex items-center justify-between gap-2 px-6 pb-2 pt-5">
            <div>
              <p className="text-base font-semibold tracking-tight text-slate-900">Notifications</p>
              <p className="text-xs text-slate-500">{unread ? `${unread} unread` : 'You are all caught up'}</p>
            </div>
            <div className="flex items-center gap-1">
              {unread > 0 && (
                <IconButton label="Mark all as read" size="sm" loading={markAll.isPending} onClick={() => markAll.mutate()}>
                  <CheckCheck className="h-4 w-4" />
                </IconButton>
              )}
              <Link to="/notifications?settings=1" onClick={close} aria-label="Notification settings" title="Notification settings" className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                <Settings2 className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="px-6 pb-3 pt-1 [&_[role=radiogroup]]:!rounded-full [&_[role=radiogroup]]:!p-1.5 [&_[role=radio]]:!rounded-full [&_[role=radio]]:!px-5 [&_[role=radio]]:!py-1.5">
            <SegmentedControl
              label="Show"
              value={view}
              onChange={setView}
              options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]}
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 [&_[class*=group]]:!rounded-2xl">
            {list.isPending ? (
              <div className="space-y-2 p-2">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}
              </div>
            ) : list.isError ? (
              <ErrorState error={list.error} retry={() => list.refetch()} className="py-8" />
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Bell className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium text-slate-700">{view === 'unread' ? 'No unread notifications' : 'No notifications yet'}</p>
                <p className="mt-1 text-xs text-slate-500">Bookings, payments and refunds you can see will show up here.</p>
              </div>
            ) : (
              <div className={cn('space-y-1.5 [&>div]:!rounded-2xl [&>div]:!px-4 [&>div]:!py-3', list.isFetching && 'opacity-80')}>
                {items.map((n) => <NotificationItem key={n.id} notification={n} compact onOpen={close} />)}
              </div>
            )}
          </div>

          <div className="p-3">
            <Link to="/notifications" onClick={close} className="focus-ring flex w-full items-center justify-center rounded-full bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-700 transition-colors hover:bg-violet-100">
              View all notifications
            </Link>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
