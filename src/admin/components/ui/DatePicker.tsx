import { useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, parseISO, startOfMonth, startOfWeek, subMonths,
} from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'

const ISO = 'yyyy-MM-dd'
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

/**
 * Date field with a custom calendar popover (replaces the browser's own date picker).
 * Values are ISO strings (yyyy-mm-dd), '' when empty, same as <input type="date">.
 */
export function DatePicker({ id, value, onChange, min, max, placeholder = 'Select date', 'aria-label': ariaLabel, className, invalid, clearable = true, disabled }: {
  id?: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  placeholder?: string
  'aria-label'?: string
  className?: string
  invalid?: boolean
  clearable?: boolean
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = value ? parseISO(value) : null
  const [month, setMonth] = useState(() => startOfMonth(selected ?? new Date()))
  const today = new Date()

  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) })
  const isDisabled = (d: Date) => {
    const iso = format(d, ISO)
    return Boolean((min && iso < min) || (max && iso > max))
  }
  const pick = (d: Date) => {
    if (isDisabled(d)) return
    onChange(format(d, ISO))
    setOpen(false)
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) setMonth(startOfMonth(selected ?? new Date()))
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            'date-trigger focus-ring inline-flex h-11 w-44 disabled:cursor-not-allowed disabled:opacity-60 items-center gap-2 rounded-full border border-zinc-200/80 bg-white px-4 text-left text-[13px] font-medium transition-colors hover:bg-white dark:border-white/10 dark:bg-[#12172a] dark:hover:bg-[#12172a]',
            value ? 'text-[#0f172b] dark:text-white' : 'text-slate-400',
            invalid && 'ring-1 ring-red-400',
            className,
          )}
        >
          <CalendarDays className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{selected ? format(selected, 'd MMM yyyy') : placeholder}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          className="z-50 w-[15.5rem] rounded-2xl border border-zinc-200/70 bg-white p-3 shadow-[0_24px_56px_-16px_rgba(15,23,43,0.3)] data-[state=open]:animate-fade-in dark:border-white/10 dark:bg-[#12172a] dark:shadow-[0_24px_56px_-16px_rgba(0,0,0,0.7)]"
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" onClick={() => setMonth((m) => subMonths(m, 1))} className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-zinc-100 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-white/[0.06]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="font-display text-[13px] font-bold text-[#0f172b] dark:text-white">{format(month, 'MMMM yyyy')}</p>
            <button type="button" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))} className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-zinc-100 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-white/[0.06]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((d) => <span key={d} className="pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{d}</span>)}
            {days.map((d) => {
              const inMonth = isSameMonth(d, month)
              const isSel = selected ? isSameDay(d, selected) : false
              const isToday = isSameDay(d, today)
              const disabled = isDisabled(d)
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  disabled={disabled}
                  onClick={() => pick(d)}
                  aria-label={format(d, 'EEEE, d MMMM yyyy')}
                  aria-pressed={isSel}
                  className={cn(
                    'mx-auto my-px flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
                    isSel
                      ? 'bg-violet-600 font-bold text-white shadow-[0_8px_16px_-8px_rgba(109,40,217,0.8)]'
                      : inMonth
                        ? 'text-[#0f172b] hover:bg-violet-50 hover:text-violet-700 dark:text-slate-100 dark:hover:bg-white/[0.08]'
                        : 'text-slate-300 hover:bg-zinc-100 dark:text-slate-600 dark:hover:bg-white/[0.05]',
                    isToday && !isSel && 'font-bold text-violet-700 ring-1 ring-violet-300 dark:text-violet-300 dark:ring-violet-400/50',
                    disabled && 'pointer-events-none opacity-30',
                  )}
                >
                  {format(d, 'd')}
                </button>
              )
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-dashed border-zinc-200 pt-2 dark:border-white/10">
            {clearable ? (
              <button type="button" onClick={() => { onChange(''); setOpen(false) }} className="focus-ring inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-zinc-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white">
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            ) : <span />}
            <button type="button" onClick={() => { setMonth(startOfMonth(today)); pick(today) }} className="focus-ring rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25">
              Today
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
