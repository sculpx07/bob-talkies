import { addDays, addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import type { CalendarEntry } from './types'

/*
 * The calendar's views and the dates each one fetches (pure, on "YYYY-MM-DD" strings).
 * A month fetches its whole grid (up to 6 weeks, bob-admin CALENDAR_MAX_DAYS = 42),
 * so the days from the next and previous months show their bookings too.
 */

export type CalendarView = 'month' | 'week' | 'day'

const WEEK = { weekStartsOn: 1 } as const
export const iso = (d: Date) => format(d, 'yyyy-MM-dd')

/** Days shown, first to last. */
export function visibleDays(view: CalendarView, anchor: string): string[] {
  const d = parseISO(anchor)
  if (view === 'day') return [anchor]
  const start = view === 'week' ? startOfWeek(d, WEEK) : startOfWeek(startOfMonth(d), WEEK)
  const end = view === 'week' ? endOfWeek(d, WEEK) : endOfWeek(endOfMonth(d), WEEK)
  return eachDayOfInterval({ start, end }).map(iso)
}

/** The date one step before / after (a month, a week or a day). */
export function shiftAnchor(view: CalendarView, anchor: string, dir: 1 | -1): string {
  const d = parseISO(anchor)
  return iso(view === 'month' ? addMonths(d, dir) : addDays(d, dir * (view === 'week' ? 7 : 1)))
}

/** "December 2026", "1 – 7 Dec 2026" or "Saturday, 19 December 2026". */
export function viewTitle(view: CalendarView, anchor: string): string {
  const d = parseISO(anchor)
  if (view === 'month') return format(d, 'MMMM yyyy')
  if (view === 'day') return format(d, 'EEEE, d MMMM yyyy')
  const days = visibleDays('week', anchor)
  const [a, b] = [parseISO(days[0]), parseISO(days[6])]
  return a.getMonth() === b.getMonth() ? `${format(a, 'd')} – ${format(b, 'd MMM yyyy')}` : `${format(a, 'd MMM')} – ${format(b, 'd MMM yyyy')}`
}

/** Entries grouped by date (each already sorted by time by the server). */
export function groupByDate(entries: CalendarEntry[]): Map<string, CalendarEntry[]> {
  const map = new Map<string, CalendarEntry[]>()
  entries.forEach((e) => map.set(e.date, [...(map.get(e.date) ?? []), e]))
  return map
}

/** Bookings that count (not tried, not cancelled). */
export const isLiveBooking = (e: CalendarEntry) => e.look !== 'tried' && e.look !== 'cancelled'
