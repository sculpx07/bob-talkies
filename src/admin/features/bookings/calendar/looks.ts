import { CalendarCheck, CalendarPlus, CheckCircle2, Clock, UserMinus, UserX, XCircle, type LucideIcon } from 'lucide-react'
import { isManualSource } from '../constants'
import type { CalendarEntry, CalendarLook } from './types'

/** A calendar look, plus `manual`: a booked entry that staff made. */
export type CalendarStyle = CalendarLook | 'manual'

/** Only booked entries turn blue; held, completed, cancelled and no-show keep their status colour. */
export const styleOf = (e: Pick<CalendarEntry, 'look' | 'source'>): CalendarStyle =>
  e.look === 'booked' && isManualSource(e.source) ? 'manual' : e.look

/**
 * How each kind of entry looks on the calendar, in the admin colours:
 * booked online = brand violet, booked by staff = blue, held = amber, done = emerald, tried = rose, cancelled / no-show = slate.
 *   card    the filled card on the grid
 *   soft    tinted chip (legend, side panel badge)
 */
export const LOOKS: Record<CalendarStyle, { label: string; icon: LucideIcon; card: string; soft: string; dot: string }> = {
  booked: {
    label: 'Booked', icon: CalendarCheck,
    card: 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-[0_8px_18px_-10px_rgba(124,58,237,0.9)]',
    soft: 'bg-violet-50 text-violet-700 ring-violet-200', dot: 'bg-violet-600',
  },
  manual: {
    label: 'Manual booking', icon: CalendarPlus,
    card: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_8px_18px_-10px_rgba(37,99,235,0.9)]',
    soft: 'bg-blue-50 text-blue-700 ring-blue-200', dot: 'bg-blue-600',
  },
  held: {
    label: 'Held, paying', icon: Clock,
    card: 'bg-gradient-to-br from-amber-400 to-amber-500 text-amber-950 shadow-[0_8px_18px_-10px_rgba(245,158,11,0.9)]',
    soft: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500',
  },
  completed: {
    label: 'Completed', icon: CheckCircle2,
    card: 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-[0_8px_18px_-10px_rgba(16,185,129,0.9)]',
    soft: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500',
  },
  tried: {
    label: 'Tried, not booked', icon: UserX,
    card: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-[0_8px_18px_-10px_rgba(244,63,94,0.9)]',
    soft: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500',
  },
  no_show: {
    label: 'No-show', icon: UserMinus,
    card: 'bg-slate-500 text-white',
    soft: 'bg-slate-100 text-slate-600 ring-slate-200', dot: 'bg-slate-500',
  },
  cancelled: {
    label: 'Cancelled', icon: XCircle,
    card: 'bg-slate-200 text-slate-500 line-through decoration-slate-400/70',
    soft: 'bg-slate-100 text-slate-500 ring-slate-200', dot: 'bg-slate-300',
  },
}

/** Legend order. */
export const LOOK_ORDER: CalendarStyle[] = ['booked', 'manual', 'held', 'completed', 'tried', 'no_show', 'cancelled']
