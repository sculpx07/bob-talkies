import { useNavigate } from 'react-router-dom'
import { Bell, Check, CircleDot, Trash2 } from 'lucide-react'
import { IconButton } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import { formatDateTime, timeAgo } from '@/admin/lib/utils/date'
import { EVENT_META, LEVEL_STYLE } from '../eventMeta'
import { useDeleteNotification, useMarkRead, useMarkUnread } from '../api'
import type { StaffNotification } from '../types'

/**
 * One notification. Clicking it marks it read and opens its link.
 *   compact  -> the bell's dropdown (no row actions)
 *   default  -> the notifications page (read / unread / delete on the right)
 */
export function NotificationItem({ notification: n, compact = false, onOpen }: {
  notification: StaffNotification
  compact?: boolean
  /** called after a click, e.g. to close the bell's dropdown */
  onOpen?: () => void
}) {
  const navigate = useNavigate()
  const markRead = useMarkRead()
  const markUnread = useMarkUnread()
  const remove = useDeleteNotification()
  const unread = !n.readAt
  const meta = EVENT_META[n.event]

  const open = () => {
    if (unread) markRead.mutate(n.id)
    onOpen?.()
    if (n.link) navigate(n.link)
  }

  return (
    <div
      className={cn(
        'group relative flex items-start gap-3 transition-colors',
        compact ? 'rounded-lg px-3 py-2.5' : 'rounded-3xl p-4 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_10px_28px_-18px_rgba(20,19,24,0.2)] hover:shadow-[0_1px_2px_rgba(20,19,24,0.05),0_14px_32px_-16px_rgba(79,70,229,0.3)] dark:shadow-none sm:p-5',
        compact
          ? (unread ? 'bg-violet-50/50 hover:bg-violet-50' : 'hover:bg-slate-50')
          : (unread ? 'bg-white ring-1 ring-violet-200 dark:bg-[#12172a] dark:ring-violet-400/30' : 'bg-white dark:bg-[#12172a]'),
      )}
    >
      <button type="button" onClick={open} className="focus-ring flex min-w-0 flex-1 items-start gap-3 rounded-md text-left">
        <span className={cn(compact ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full [&>svg]:h-4 [&>svg]:w-4' : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl [&>svg]:h-5 [&>svg]:w-5', LEVEL_STYLE[n.level])}>
          {meta?.icon ?? <Bell />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block text-sm', unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700')}>{n.title}</span>
          {n.body && <span className={cn('mt-0.5 block text-sm text-slate-500', compact && 'line-clamp-2')}>{n.body}</span>}
          <span className="mt-1 block text-xs text-slate-400" title={formatDateTime(n.createdAt)}>
            {timeAgo(n.createdAt)}
          </span>
        </span>
      </button>

      {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-violet-600" aria-label="Unread" />}

      {!compact && (
        <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          {unread ? (
            <IconButton label="Mark as read" size="sm" onClick={() => markRead.mutate(n.id)}>
              <Check className="h-4 w-4" />
            </IconButton>
          ) : (
            <IconButton label="Mark as unread" size="sm" onClick={() => markUnread.mutate(n.id)}>
              <CircleDot className="h-4 w-4" />
            </IconButton>
          )}
          <IconButton label="Delete" size="sm" onClick={() => remove.mutate(n.id)}>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </div>
      )}
    </div>
  )
}
