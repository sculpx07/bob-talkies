import type { HTMLAttributes, ReactNode } from 'react'
import {
  BadgePercent, CalendarDays, Cake, Check, CreditCard, History, Package, Receipt, Save, Sparkles, Star, Tag, UserRound, Users, Wallet,
} from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { CARD_FIELDS } from '@/admin/components/ui/FormSection'

/*
 * Modern look for the booking forms: roomy rounded cards, a coloured icon tile per section,
 * no divider lines, soft borderless fields. Same API as the shared Card / CardHeader / CardBody.
 */

const ICONS: Record<string, { icon: ReactNode; tile: string }> = {
  When: { icon: <CalendarDays />, tile: 'from-violet-500 to-indigo-600' },
  Package: { icon: <Package />, tile: 'from-fuchsia-500 to-pink-600' },
  'Guests & decoration': { icon: <Users />, tile: 'from-sky-500 to-blue-600' },
  'Cakes & add-ons': { icon: <Cake />, tile: 'from-amber-400 to-orange-500' },
  Customer: { icon: <UserRound />, tile: 'from-emerald-500 to-teal-600' },
  Coupon: { icon: <Tag />, tile: 'from-rose-500 to-red-600' },
  'Instant discount': { icon: <BadgePercent />, tile: 'from-orange-500 to-red-500' },
  'BOB Points': { icon: <Star />, tile: 'from-yellow-400 to-amber-500' },
  Price: { icon: <Receipt />, tile: 'from-violet-500 to-indigo-600' },
  'Save as': { icon: <Save />, tile: 'from-violet-500 to-indigo-600' },
  Booking: { icon: <CalendarDays />, tile: 'from-violet-500 to-indigo-600' },
  Bill: { icon: <Receipt />, tile: 'from-sky-500 to-blue-600' },
  Payments: { icon: <Wallet />, tile: 'from-emerald-500 to-teal-600' },
  'Online payment attempts': { icon: <CreditCard />, tile: 'from-fuchsia-500 to-pink-600' },
  History: { icon: <History />, tile: 'from-sky-500 to-blue-600' },
}

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[28px] bg-white shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] ring-1 ring-zinc-200/70 dark:bg-[#12172a] dark:ring-white/[0.08]',
        className,
      )}
      {...rest}
    />
  )
}

export function CardHeader({ title, description, eyebrow, actions, className }: {
  title: ReactNode
  description?: ReactNode
  eyebrow?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  const look = (typeof title === 'string' && ICONS[title]) || { icon: <Sparkles />, tile: 'from-violet-500 to-indigo-600' }
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 px-6 pb-1 pt-6', className)}>
      <div className="flex min-w-0 items-center gap-3.5">
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.55)] [&>svg]:h-5 [&>svg]:w-5', look.tile)}>
          {look.icon}
        </span>
        <div className="min-w-0">
          {eyebrow && <div className="mb-1">{eyebrow}</div>}
          <h2 className="font-display text-base font-bold leading-tight tracking-tight text-slate-900 dark:text-white">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-[#62748e] dark:text-slate-400">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

export function CardBody({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-6 pb-6 pt-5', className)} {...rest} />
}

/** quiet filled fields, the same in every form and dialog */
export const FIELD_LOOK = CARD_FIELDS

/**
 * A booking step: its own white card with a numbered badge (a green tick once done), the title and a line of
 * help in the header, and the fields underneath.
 */
export function Step({ n, title, description, done, children, id }: {
  n: number
  title: ReactNode
  description?: ReactNode
  done?: boolean
  last?: boolean
  id?: string
  children: ReactNode
}) {
  return (
    <section id={id} className="rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
      <header className="flex items-center gap-4 border-b border-zinc-100 px-6 py-5 dark:border-white/[0.06] sm:px-8">
        <span className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white',
          done ? 'bg-emerald-500' : 'bg-violet-600',
        )}>
          {done ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold leading-tight text-slate-900 dark:text-white">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
        </div>
      </header>
      <div className={cn('p-6 sm:p-8', CARD_FIELDS)}>
        {children}
      </div>
    </section>
  )
}

/** The steps, one under the other. */
export function TimelineFrame({ children }: { children: ReactNode }) {
  return <div className="space-y-6">{children}</div>
}

const TINTS: Record<string, string> = {
  Coupon: 'bg-[linear-gradient(135deg,#fff1f2,#ffffff_60%)] ring-rose-100',
  'Instant discount': 'bg-[linear-gradient(135deg,#fff7ed,#ffffff_60%)] ring-orange-100',
  'BOB Points': 'bg-[linear-gradient(135deg,#fffbeb,#ffffff_60%)] ring-amber-100',
  Price: 'bg-white ring-zinc-200/70',
  'Save as': 'bg-white ring-zinc-200/70',
}

/** A section of the summary sheet: a small icon and title, then its content. No divider lines; the sheet's spacing separates them. */
export function Panel({ title, description, actions, children, className }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  const icon = typeof title === 'string' ? ICONS[title]?.icon : undefined
  return (
    <section className={className}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            {icon && <span className="text-violet-500 dark:text-violet-300 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
            {title}
          </h2>
          {description && <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
