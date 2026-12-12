import {
  addDays, addMonths, differenceInCalendarDays, endOfMonth, endOfWeek, format, isValid, parseISO, startOfMonth, startOfWeek, subMonths,
} from 'date-fns'
import { todayISO } from '@/admin/lib/utils/date'

/*
 * The period the bookings board shows: one day, a week (Mon-Sun), a month, or a
 * custom range of at most MAX_BOARD_DAYS days (bob-admin MAX_BOARD_DAYS).
 * Pure functions on "YYYY-MM-DD" strings; the page keeps the period in the URL.
 */

export type PeriodKind = 'day' | 'week' | 'month' | 'custom'
export interface BoardPeriod {
  kind: PeriodKind
  from: string
  to: string
}

export const MAX_BOARD_DAYS = 31

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const WEEK = { weekStartsOn: 1 } as const

export const dayPeriod = (date: string): BoardPeriod => ({ kind: 'day', from: date, to: date })
export const weekPeriod = (date: string): BoardPeriod => ({
  kind: 'week', from: iso(startOfWeek(parseISO(date), WEEK)), to: iso(endOfWeek(parseISO(date), WEEK)),
})
export const monthPeriod = (date: string): BoardPeriod => ({
  kind: 'month', from: iso(startOfMonth(parseISO(date))), to: iso(endOfMonth(parseISO(date))),
})

/** Days in the period, both ends included. */
export const periodDays = (p: BoardPeriod) => differenceInCalendarDays(parseISO(p.to), parseISO(p.from)) + 1

/** Quick picks on the board; 'custom' is the free range. */
export const PERIOD_PRESETS = [
  { value: 'today', label: 'Today', period: () => dayPeriod(todayISO()) },
  { value: 'week', label: 'This week', period: () => weekPeriod(todayISO()) },
  { value: 'month', label: 'This month', period: () => monthPeriod(todayISO()) },
  { value: 'last-month', label: 'Last month', period: () => monthPeriod(iso(subMonths(new Date(), 1))) },
] as const
export type PresetValue = (typeof PERIOD_PRESETS)[number]['value'] | 'custom'

/** The preset the period equals ('custom' for a custom range), or '' (e.g. another single day). */
export function presetOf(p: BoardPeriod): PresetValue | '' {
  if (p.kind === 'custom') return 'custom'
  const match = PERIOD_PRESETS.find((preset) => {
    const q = preset.period()
    return q.kind === p.kind && q.from === p.from && q.to === p.to
  })
  return match?.value ?? ''
}

/** The previous / next day, week or month; a custom range moves by its own length. */
export function shiftPeriod(p: BoardPeriod, direction: 1 | -1): BoardPeriod {
  const from = parseISO(p.from)
  switch (p.kind) {
    case 'day': return dayPeriod(iso(addDays(from, direction)))
    case 'week': return weekPeriod(iso(addDays(from, 7 * direction)))
    case 'month': return monthPeriod(iso(addMonths(from, direction)))
    case 'custom': {
      const days = periodDays(p) * direction
      return { kind: 'custom', from: iso(addDays(from, days)), to: iso(addDays(parseISO(p.to), days)) }
    }
  }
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

/** Why a custom range cannot be shown, or null when it is fine. */
export function rangeProblem(from: string, to: string): string | null {
  if (!from || !to) return 'Pick both dates'
  if (from > to) return 'The end date is before the start date'
  if (periodDays({ kind: 'custom', from, to }) > MAX_BOARD_DAYS) return `Pick at most ${MAX_BOARD_DAYS} days`
  return null
}

const validDate = (v: string | null): v is string => Boolean(v) && /^\d{4}-\d{2}-\d{2}$/.test(v!) && isValid(parseISO(v!))

/**
 * The period in the URL: ?date= (a day), ?period=week|month&from= or ?period=custom&from=&to=.
 * No period in the URL = this week (the default view); an unreadable one falls back to this week too.
 */
export function periodFromParams(params: URLSearchParams): BoardPeriod {
  const kind = params.get('period')
  const from = params.get('from')
  const to = params.get('to')
  if (kind === 'week' && validDate(from)) return weekPeriod(from)
  if (kind === 'month' && validDate(from)) return monthPeriod(from)
  if (kind === 'custom' && validDate(from) && validDate(to) && !rangeProblem(from, to)) return { kind: 'custom', from, to }
  const date = params.get('date')
  return validDate(date) ? dayPeriod(date) : weekPeriod(todayISO())
}

/** The URL form of a period (this week, the default, needs nothing). */
export function periodToParams(p: BoardPeriod): Record<string, string> {
  if (p.kind === 'day') return { date: p.from }
  if (presetOf(p) === 'week') return {}
  return p.kind === 'custom' ? { period: p.kind, from: p.from, to: p.to } : { period: p.kind, from: p.from }
}
