import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck, Settings2, X } from 'lucide-react'
import { Button, Drawer, ErrorState, IconButton, SegmentedControl, Skeleton } from '@/admin/components/ui'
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
    <>
      <IconButton
        label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        onClick={() => setOpen(true)}
        className="relative h-10 w-10 rounded-full bg-[#f4f5f9] text-[#475569] hover:bg-[#e7eaf2] hover:text-[#334155] dark:bg-[#181e34] dark:text-slate-200 dark:hover:bg-[#222a46]"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-red-500 px-1 text-[0.625rem] font-semibold leading-none text-white ring-2 ring-white dark:ring-[#0e1222]">
            {badge}
          </span>
        )}
      </IconButton>

      <Drawer open={open} onOpenChange={setOpen} title="Notifications" className="w-[min(100vw,26rem)] bg-[#F6F7FB] dark:bg-[#0e1222]">
        <div className="flex items-start justify-between gap-3 px-6 pb-4 pt-6">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-7 w-1.5 rounded-full bg-gradient-to-b from-violet-500 to-fuchsia-500" />
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">Notifications</h2>
            {unread > 0 && <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-500/25 dark:text-violet-200">{unread} new</span>}
          </div>
          <IconButton label="Close" size="sm" onClick={close}><X className="h-4 w-4" /></IconButton>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-6">
          <Button variant="secondary" leftIcon={<CheckCheck className="h-4 w-4" />} disabled={!unread} loading={markAll.isPending} onClick={() => markAll.mutate()} className="!h-9 !px-4 !text-[13px]">Mark all read</Button>
          <Link to="/notifications?settings=1" onClick={close} className="focus-ring inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-slate-700 shadow-sm hover:text-violet-700 dark:bg-[#181e34] dark:text-slate-200">
            <Settings2 className="h-4 w-4" /> Settings
          </Link>
        </div>

        <div className="px-6 pt-4">
          <SegmentedControl
            label="Show"
            value={view}
            onChange={setView}
            options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]}
          />
        </div>

        <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-5">
          {list.isPending ? (
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-3xl" />)
          ) : list.isError ? (
            <ErrorState error={list.error} retry={() => list.refetch()} className="py-8" />
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(20,19,24,0.04)] dark:bg-[#12172a]">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-500 dark:bg-violet-500/15"><Bell className="h-5 w-5" /></span>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{view === 'unread' ? 'You are all caught up' : 'No notifications yet'}</p>
              <p className="mt-1 text-xs text-slate-500">Bookings, payments and refunds you can see will show up here.</p>
            </div>
          ) : (
            <div className={cn('space-y-3', list.isFetching && 'opacity-80')}>
              {items.map((n, i) => (
                <div key={n.id} className="animate-slide-up [animation-fill-mode:both]" style={{ animationDelay: `${150 + i * 50}ms` }}>
                  <NotificationItem notification={n} onOpen={close} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 pb-6 pt-2">
          <Link to="/notifications" onClick={close} className="focus-ring flex w-full items-center justify-center rounded-full bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_-10px_rgba(124,58,237,0.7)] hover:bg-violet-700">
            View all notifications
          </Link>
        </div>
      </Drawer>
    </>
  )
}
