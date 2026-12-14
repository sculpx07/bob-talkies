import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import { AlertTriangle, Inbox } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { Button } from './Button'

/** Grey placeholder block while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/70 dark:bg-white/[0.06]', className)} aria-hidden="true" />
}

export function EmptyState({ icon, title, description, action, className }: {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  const calm = useReducedMotion()
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <motion.div
        className="mb-5 flex h-28 w-28 items-center justify-center rounded-full bg-violet-500/[0.07] dark:bg-violet-400/10"
        animate={calm ? undefined : { scale: [1, 1.08, 1], opacity: [1, 0.75, 1] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.div
          className="flex h-20 w-20 items-center justify-center rounded-full bg-violet-500/10 dark:bg-violet-400/15"
          animate={calm ? undefined : { scale: [1, 1.1, 1] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        >
          <motion.div
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#8b5cf6,#6366f1)] text-white shadow-[0_10px_22px_-8px_rgba(99,102,241,0.7)] [&>svg]:h-5 [&>svg]:w-5"
            initial={calm ? false : { scale: 0.6, opacity: 0 }}
            animate={calm ? undefined : { scale: 1, opacity: 1, y: [0, -5, 0], rotate: [0, -4, 4, 0] }}
            transition={{ scale: { type: 'spring', stiffness: 260, damping: 16 }, opacity: { duration: 0.3 }, y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }, rotate: { duration: 6.4, repeat: Infinity, ease: 'easeInOut', delay: 0.4 } }}
          >
            {icon ?? <Inbox />}
          </motion.div>
        </motion.div>
      </motion.div>
      <motion.p className="font-display text-lg font-bold text-[#0f172b] dark:text-white" initial={calm ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.35 }}>{title}</motion.p>
      {description && <p className="mt-1.5 max-w-sm text-sm text-[#62748e] dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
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
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-500/15 dark:text-red-400">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{errorMessage(error)}</p>
      {retry && <Button variant="secondary" size="sm" className="mt-4" onClick={retry}>Try again</Button>}
    </div>
  )
}
