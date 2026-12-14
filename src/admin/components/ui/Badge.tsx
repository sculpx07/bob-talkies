import type { ReactNode } from 'react'
import { cn } from '@/admin/lib/utils/cn'

const tones = {
  neutral: 'bg-zinc-100/80 text-zinc-700 ring-zinc-200/80 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10',
  brand: 'bg-violet-50 text-violet-800 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30',
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  danger: 'bg-red-50 text-red-700 ring-red-200/80 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
  info: 'bg-sky-50 text-sky-800 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
} as const

export type BadgeTone = keyof typeof tones

export function Badge({ tone = 'neutral', dot, className, children }: { tone?: BadgeTone; dot?: boolean; className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ring-1 ring-inset', tones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  )
}

/** Maps a status value to a badge using a { value: { label, tone } } table defined per feature. */
export function StatusBadge<T extends string>({ status, map }: { status: T; map: Record<T, { label: string; tone: BadgeTone }> }) {
  const entry = map[status] ?? { label: status, tone: 'neutral' as const }
  return <Badge tone={entry.tone} dot>{entry.label}</Badge>
}
