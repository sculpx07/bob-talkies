import type { ReactNode } from 'react'
import { AlertTriangle, Inbox } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { Button } from './Button'

/** Grey placeholder block while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/70', className)} aria-hidden="true" />
}

export function EmptyState({ icon, title, description, action, className }: {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-slate-100/70 text-slate-400">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.15)] [&>svg]:h-6 [&>svg]:w-6">
          {icon ?? <Inbox className="h-5 w-5" />}
        </div>
      </div>
      <p className="text-base font-semibold tracking-tight text-slate-900">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-slate-400">{description}</p>}
      {action && <div className="mt-6 [&_button]:!h-11 [&_button]:!rounded-full [&_button]:!px-6">{action}</div>}
    </div>
  )
}

/** Shown when a query fails; `retry` re-runs it. */
export function ErrorState({ error, retry, title = 'Could not load this', className }: {
  error?: unknown
  retry?: () => void
  title?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)} role="alert">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-500">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{errorMessage(error)}</p>
      {retry && <Button variant="secondary" size="sm" className="mt-4" onClick={retry}>Try again</Button>}
    </div>
  )
}
