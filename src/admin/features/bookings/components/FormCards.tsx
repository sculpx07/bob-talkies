import type { HTMLAttributes, ReactNode } from 'react'
import {
  BadgePercent, CalendarDays, Cake, CreditCard, History, Package, Receipt, Save, Sparkles, Star, Tag, UserRound, Users, Wallet,
} from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'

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
  'Save as': { icon: <Save />, tile: 'from-slate-600 to-slate-800' },
  Booking: { icon: <CalendarDays />, tile: 'from-violet-500 to-indigo-600' },
  Bill: { icon: <Receipt />, tile: 'from-sky-500 to-blue-600' },
  Payments: { icon: <Wallet />, tile: 'from-emerald-500 to-teal-600' },
  'Online payment attempts': { icon: <CreditCard />, tile: 'from-fuchsia-500 to-pink-600' },
  History: { icon: <History />, tile: 'from-slate-600 to-slate-800' },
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
          <h2 className="font-display text-base font-bold leading-tight tracking-tight text-[#0f172b] dark:text-white">{title}</h2>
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

/** soft, borderless fields for a whole form */
export const FIELD_LOOK = [
  '[&_.field]:rounded-xl [&_.field]:border-0 [&_.field]:bg-zinc-100 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_.field:focus]:ring-2',
  'dark:[&_.field]:bg-[#181e34] dark:[&_.field:focus]:bg-[#1d2440] dark:[&_.field]:text-white',
  '[&_label]:text-[13px] [&_label]:font-semibold [&_label]:text-slate-600 dark:[&_label]:text-slate-300',
].join(' ')

/** A numbered step on a vertical rail: number bubble + title on the left, the fields on a soft panel. */
export function Step({ n, title, description, done, last, children }: {
  n: number
  title: ReactNode
  description?: ReactNode
  done?: boolean
  last?: boolean
  children: ReactNode
}) {
  return (
    <section className="relative pl-14 sm:pl-16">
      {!last && <span aria-hidden="true" className="absolute bottom-[-1.5rem] left-[1.15rem] top-11 w-px border-l-2 border-dashed border-violet-200 dark:border-white/10 sm:left-5" />}
      <span
        className={cn(
          'absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-bold ring-4 ring-[#F6F7FB] dark:ring-[#090b16]',
          done
            ? 'bg-emerald-500 text-white'
            : 'bg-[linear-gradient(135deg,#7c3aed,#4f46e5)] text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.7)]',
        )}
      >
        {done ? '✓' : n}
      </span>
      <div className="mb-3 min-h-10">
        <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-[#0f172b] dark:text-white">{title}</h2>
        {description && <p className="mt-0.5 text-xs leading-relaxed text-[#62748e] dark:text-slate-400">{description}</p>}
      </div>
      <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] ring-1 ring-zinc-200/70 dark:bg-[#12172a] dark:ring-white/[0.08] sm:p-6">
        {children}
      </div>
    </section>
  )
}

const TINTS: Record<string, string> = {
  Coupon: 'bg-[linear-gradient(135deg,#fff1f2,#ffffff_60%)] ring-rose-100',
  'Instant discount': 'bg-[linear-gradient(135deg,#fff7ed,#ffffff_60%)] ring-orange-100',
  'BOB Points': 'bg-[linear-gradient(135deg,#fffbeb,#ffffff_60%)] ring-amber-100',
  Price: 'bg-white ring-zinc-200/70',
  'Save as': 'bg-white ring-zinc-200/70',
}

/** Compact side panel for the summary column: small icon + title row, tinted by topic, content below. */
export function Panel({ title, description, actions, children, className }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  const key = typeof title === 'string' ? title : ''
  const look = ICONS[key] ?? { icon: <Sparkles />, tile: 'from-violet-500 to-indigo-600' }
  return (
    <section
      className={cn(
        'rounded-3xl p-5 shadow-[0_8px_24px_-14px_rgba(20,19,24,0.12)] ring-1 dark:bg-none dark:bg-[#12172a] dark:ring-white/[0.08]',
        TINTS[key] ?? 'bg-white ring-zinc-200/70',
        className,
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.5)] [&>svg]:h-[18px] [&>svg]:w-[18px]', look.tile)}>
            {look.icon}
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold leading-tight text-[#0f172b] dark:text-white">{title}</h2>
            {description && <p className="mt-0.5 text-[11.5px] leading-snug text-[#62748e] dark:text-slate-400">{description}</p>}
          </div>
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
