import { useState, type ReactNode } from 'react'
import { AlertTriangle, Check, Copy, ShieldCheck } from 'lucide-react'
import { Button } from '@/admin/components/ui'
import { formatDateTime } from '@/admin/lib/utils/date'
import { cn } from '@/admin/lib/utils/cn'
import type { LastCheck } from './types'

/** Read-only value with a Copy button (webhook URLs, generated secrets). */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-xl bg-zinc-50 px-4 py-3 font-mono text-xs text-slate-800 dark:bg-white/[0.06] dark:text-slate-200">{value}</code>
      <Button
        size="sm"
        variant="secondary"
        aria-label={`Copy ${label}`}
        leftIcon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* selectable anyway */ }
        }}
      >
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  )
}

/** Result of the last "Test connection". */
export function LastCheckLine({ check }: { check: LastCheck | null }) {
  if (!check) return null
  return (
    <p className={cn('flex items-center gap-2 text-sm', check.ok ? 'text-emerald-700' : 'text-red-600')}>
      {check.ok ? <ShieldCheck className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
      {check.message} <span className="text-xs text-slate-500">· {formatDateTime(check.at)}</span>
    </p>
  )
}

/** Shown when the server has no SETTINGS_ENCRYPTION_KEY. */
export function NoSecretsWarning() {
  return (
    <p role="alert" className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> The server cannot store secrets yet: SETTINGS_ENCRYPTION_KEY is not set on it.
    </p>
  )
}

/** Hint under a write-only secret field. */
export const secretHint = (set: boolean, hint: string) => (set ? `Saved (${hint}). Leave empty to keep it.` : 'Not set')


/** A settings card with a coloured side panel (icon, title, what it is for) and the content beside it. */
export function SplitCard({ icon, title, description, badge, children, className, layout = 'side' }: {
  /** 'top' puts the title strip above the content: for long forms, where a tall side panel would stay empty */
  layout?: 'side' | 'top'
  icon: ReactNode
  title: string
  description: ReactNode
  badge?: ReactNode
  children: ReactNode
  className?: string
}) {
  if (layout === 'top') {
    return (
      <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_16px_40px_-24px_rgba(79,70,229,0.28)] dark:bg-[#12172a] dark:shadow-none">
        <div className="flex flex-wrap items-center gap-4 bg-violet-50/80 px-6 py-5 text-slate-900 dark:bg-violet-500/10 dark:text-white sm:px-8">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm dark:bg-white/10 dark:text-violet-300 [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold leading-tight">{title}</h2>
            <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>
          </div>
          {badge}
        </div>
        <div className={cn('min-w-0 space-y-5 p-6 sm:p-8', className)}>{children}</div>
      </section>
    )
  }
  return (
    <section className="grid overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_16px_40px_-24px_rgba(79,70,229,0.28)] dark:bg-[#12172a] dark:shadow-none lg:grid-cols-[18rem_1fr]">
      <div className="relative flex flex-col gap-4 overflow-hidden bg-violet-50/80 p-7 text-slate-900 dark:bg-violet-500/10 dark:text-white">
        <span className="pointer-events-none absolute -bottom-14 -right-14 h-44 w-44 rounded-full bg-violet-100/80 dark:bg-white/[0.04]" />
        <span className="pointer-events-none absolute -right-5 top-28 h-16 w-16 rounded-full bg-violet-100/60 dark:bg-white/[0.04]" />
        <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm dark:bg-white/10 dark:text-violet-300 [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
        <div className="relative space-y-2">
          <h2 className="font-display text-xl font-semibold leading-tight">{title}</h2>
          <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 [&_strong]:font-semibold [&_strong]:text-slate-800 dark:[&_strong]:text-white">{description}</p>
        </div>
        {badge && <div className="relative mt-auto">{badge}</div>}
      </div>
      <div className={cn('min-w-0 space-y-5 p-6 sm:p-8', className)}>{children}</div>
    </section>
  )
}

/** One numbered step of a how-to. */
export function Step({ n, title, children }: { n: number; title: ReactNode; children?: ReactNode }) {
  return (
    <li className="relative flex gap-4 [&:not(:last-child)]:pb-7 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:bottom-1 [&:not(:last-child)]:before:left-4 [&:not(:last-child)]:before:top-10 [&:not(:last-child)]:before:-ml-px [&:not(:last-child)]:before:border-l-2 [&:not(:last-child)]:before:border-dashed [&:not(:last-child)]:before:border-violet-200 dark:[&:not(:last-child)]:before:border-violet-400/30">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700 dark:bg-violet-500/25 dark:text-violet-200">{n}</span>
      <div className="min-w-0 flex-1 space-y-2 pt-1 text-sm text-slate-600 dark:text-slate-300 [&_strong]:font-semibold [&_strong]:text-slate-800 dark:[&_strong]:text-white">
        <p>{title}</p>
        {children}
      </div>
    </li>
  )
}
