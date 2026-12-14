import { format, formatDistanceToNow, isWeekend, parseISO } from 'date-fns'

/** Saturday or Sunday, as weekend prices use (bob-admin WEEKEND_DAYS). */
export const isWeekendDate = (date: string | null | undefined) => Boolean(date) && isWeekend(parseISO(date!))

/** Today as "YYYY-MM-DD" in the browser's timezone (staff are at the venue). */
export const todayISO = () => format(new Date(), 'yyyy-MM-dd')

/** "2026-12-02" -> "Wed, 2 Dec 2026" */
export const formatDate = (date: string | null | undefined) =>
  date ? format(parseISO(date), 'EEE, d MMM yyyy') : '—'

/** ISO timestamp -> "2 Dec 2026, 5:30 PM" */
export const formatDateTime = (iso: string | null | undefined) =>
  iso ? format(new Date(iso), 'd MMM yyyy, h:mm a') : '—'

/** ISO timestamp -> "5 minutes ago" */
export const timeAgo = (iso: string | null | undefined) =>
  iso ? formatDistanceToNow(new Date(iso), { addSuffix: true }) : '—'

/** "17:30" -> "5:30 PM" */
export function formatTime(time: string | null | undefined): string {
  if (!time) return '—'
  const [h, m] = time.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`
}

const VENUE_TZ = 'Asia/Kolkata'
const toMinutes = (time: string) => { const [h, m] = time.split(':').map(Number); return h * 60 + m }

/** The venue's date ("YYYY-MM-DD") and minutes since midnight right now (IST, whatever the computer's zone). */
export function venueNow(now = new Date()): { date: string; minutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: VENUE_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  )
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) }
}

/**
 * Where a slot on `date` stands right now, in venue time: still to come, under way, or over.
 * A slot ending at or before its start (21:30 – 00:30) ends the next day.
 */
export function slotTiming(date: string, start: string, end: string, now = new Date()): 'upcoming' | 'started' | 'finished' {
  const v = venueNow(now)
  if (date > v.date) return 'upcoming'
  const startMin = toMinutes(start)
  let endMin = toMinutes(end)
  if (endMin <= startMin) endMin += 24 * 60
  // minutes since the slot's day began (yesterday's overnight slot: + a whole day)
  const dayDiff = Math.round((Date.parse(`${v.date}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000)
  const nowMin = v.minutes + dayDiff * 24 * 60
  if (nowMin < startMin) return 'upcoming'
  return nowMin < endMin ? 'started' : 'finished'
}
