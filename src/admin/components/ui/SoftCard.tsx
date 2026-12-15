import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/admin/lib/utils/cn'

/*
 * Plain modern card for detail pages: white, rounded, soft shadow, no divider lines,
 * a small quiet icon badge and a bold title. No coloured tiles or gradients.
 */

export function SoftCard({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn('rounded-[28px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none', className)}
      {...rest}
    />
  )
}

export const SOFT_TONES = {
  violet: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300',
  sky: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
  emerald: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
  rose: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300',
  amber: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
  fuchsia: 'bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-500/20 dark:text-fuchsia-300',
  orange: 'bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-300',
} as const
export type SoftTone = keyof typeof SOFT_TONES

export function SoftHeader({ title, description, icon, tone = 'violet', actions, className }: {
  tone?: SoftTone
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-5 flex flex-wrap items-center justify-between gap-3', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl [&>svg]:h-5 [&>svg]:w-5', SOFT_TONES[tone])}>
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-bold leading-tight tracking-tight text-[#0f172b] dark:text-white">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-[#62748e] dark:text-slate-400">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 [&_button]:rounded-full [&_button:not(.bg-violet-600)]:border-0 [&_button:not(.bg-violet-600)]:bg-zinc-100 [&_button:not(.bg-violet-600)]:text-slate-700 [&_button:not(.bg-violet-600):hover]:bg-zinc-200 dark:[&_button:not(.bg-violet-600)]:bg-white/[0.08] dark:[&_button:not(.bg-violet-600)]:text-slate-100 dark:[&_button:not(.bg-violet-600):hover]:bg-white/[0.14]">{actions}</div>}
    </div>
  )
}

/** small caps label used above a group inside a card */
export function SoftLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-700 dark:text-violet-300', className)}>
      <span aria-hidden="true" className="h-4 w-1 rounded-full bg-gradient-to-b from-violet-500 to-pink-500" />{children}
    </p>
  )
}
