import { addDays, addMonths, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'

/*
 * The period the slot board shows (Slots & calendar page): one day, a week (Mon-Sun) or a month.
 * Pure functions on "YYYY-MM-DD" strings. The Bookings calendar has its own (calendar/period.ts).
 */

export type PeriodKind = 'day' | 'week' | 'month'
export interface BoardPeriod {
  kind: PeriodKind
  from: string
  to: string
}

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const WEEK = { weekStartsOn: 1 } as const

export const dayPeriod = (date: string): BoardPeriod => ({ kind: 'day', from: date, to: date })
export const weekPeriod = (date: string): BoardPeriod => ({
  kind: 'week', from: iso(startOfWeek(parseISO(date), WEEK)), to: iso(endOfWeek(parseISO(date), WEEK)),
})
export const monthPeriod = (date: string): BoardPeriod => ({
  kind: 'month', from: iso(startOfMonth(parseISO(date))), to: iso(endOfMonth(parseISO(date))),
})

/** The previous / next day, week or month. */
export function shiftPeriod(p: BoardPeriod, direction: 1 | -1): BoardPeriod {
  const from = parseISO(p.from)
  if (p.kind === 'day') return dayPeriod(iso(addDays(from, direction)))
  if (p.kind === 'week') return weekPeriod(iso(addDays(from, 7 * direction)))
  return monthPeriod(iso(addMonths(from, direction)))
}

/** "Sat, 12 Dec 2026" · "8 – 14 Dec 2026" · "December 2026" · "28 Nov – 4 Dec 2026" */
export function periodLabel(p: BoardPeriod): string {
  const from = parseISO(p.from)
  const to = parseISO(p.to)
  if (p.kind === 'day') return format(from, 'EEE, d MMM yyyy')
  if (p.kind === 'month') return format(from, 'MMMM yyyy')
  const sameYear = from.getFullYear() === to.getFullYear()
  const sameMonth = sameYear && from.getMonth() === to.getMonth()
  return `${format(from, sameMonth ? 'd' : sameYear ? 'd MMM' : 'd MMM yyyy')} – ${format(to, 'd MMM yyyy')}`
}
