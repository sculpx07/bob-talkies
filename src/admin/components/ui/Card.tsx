import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/admin/lib/utils/cn'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_16px_40px_-24px_rgba(79,70,229,0.28)] ring-1 ring-violet-100/70 dark:ring-white/[0.07]', className)} {...rest} />
}

export function CardHeader({ title, description, eyebrow, actions, className, icon }: {
  /** small violet tile before the title */
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  eyebrow?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 px-6 pb-1 pt-6', className)}>
      <div className="flex min-w-0 items-start gap-4">
        {icon && <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 [&>svg]:h-5 [&>svg]:w-5">{icon}</span>}
        <div className="min-w-0">
        {eyebrow && <div className="mb-1">{eyebrow}</div>}
        <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h2>
        {description && <p className="mt-1 text-[13px] leading-relaxed text-zinc-500">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

export function CardBody({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-6 pb-6 pt-4', className)} {...rest} />
}

export function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center justify-end gap-2 px-6 pb-5 pt-1', className)} {...rest} />
}
