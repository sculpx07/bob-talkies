import { Link } from 'react-router-dom'
import { CalendarDays, CalendarOff, Lock, Tag } from 'lucide-react'
import { Badge, DatePicker, EmptyState, ErrorState, Skeleton, SoftHeader, StatusBadge } from '@/admin/components/ui'
import { BOOKING_STATUS_BADGE } from '@/admin/features/bookings/constants'
import { formatDate, formatTime } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'
import { useDaySchedule } from '../api'
import type { TheatreRef } from '../types'
import { SCHEDULE_STATUS_BADGE, SPECIAL_DATE_BADGE, formatDuration } from '../utils'

/** What a theatre's day looks like to customers: each slot open / held / booked / blocked, with its price. */
export function DayPreviewTab({ theatre, date, onDateChange }: { theatre: TheatreRef; date: string; onDateChange: (date: string) => void }) {
  const day = useDaySchedule(theatre.id, date)
  const data = day.data

  return (
    <div>
      <SoftHeader
        icon={<CalendarDays />}
        tone="sky"
        title={`${theatre.name} on ${formatDate(date)}`}
        description={data ? `${data.isWeekend ? 'Weekend' : 'Weekday'} prices apply.` : undefined}
        actions={<DatePicker aria-label="Date" className="!w-auto !border !border-zinc-200/80 !bg-white !pr-5 hover:!bg-white dark:!border-white/10 dark:!bg-[#12172a]" clearable={false} value={date} onChange={(d) => d && onDateChange(d)} />}
      />
      <div className="space-y-4">
        {data?.dayBlocked && (
          <div className="flex items-center gap-2 rounded-2xl bg-zinc-100 px-4 py-3 text-sm text-slate-700 dark:bg-white/[0.06] dark:text-slate-200">
            <Lock className="h-4 w-4" /> Whole day blocked: {data.dayBlocked.reason}
          </div>
        )}
        {data?.specialDate && (
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <StatusBadge status={data.specialDate.type} map={SPECIAL_DATE_BADGE} />
            {data.specialDate.note}
          </div>
        )}
        {data && !data.theatre.isActive && <Badge tone="danger">Theatre is inactive: nothing can be booked</Badge>}

        {day.error ? (
          <ErrorState error={day.error} retry={() => day.refetch()} />
        ) : day.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-40 !rounded-[28px]" />)}</div>
        ) : !data?.slots.length ? (
          <EmptyState icon={<CalendarOff className="h-5 w-5" />} title="No slots run on this day" description="Add slots, or check which days they run on." />
        ) : (
          <ul className={cn('grid gap-5 sm:grid-cols-2 lg:grid-cols-3', day.isPlaceholderData && 'opacity-60')}>
            {data.slots.map((s) => {
              const look = LOOK[s.status] ?? LOOK.blocked
              return (
                <li key={s.id} className="flex flex-col rounded-[24px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="whitespace-nowrap font-display text-lg font-bold leading-tight tracking-tight text-slate-900 dark:text-white">{formatTime(s.startTime)} – {formatTime(s.endTime)}</p>
                      <p className="mt-1 text-xs text-slate-500">{formatDuration(s.durationMinutes)}{s.option ? ` · ${s.option}` : ''}{s.note ? ` (${s.note})` : ''}{s.label ? ` · ${s.label}` : ''}</p>
                    </div>
                    <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', look.pill)}>
                      <span className={cn('h-1.5 w-1.5 rounded-full', look.dot)} />{SCHEDULE_STATUS_BADGE[s.status]?.label ?? s.status}
                    </span>
                  </div>

                  <div className="mt-auto pt-5">
                    {s.offer ? (
                      <>
                        <p className="flex items-baseline gap-2 tabular-nums">
                          <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">{formatPaise(s.offer.pricePaise)}</span>
                          <s className="text-sm text-slate-400">{formatPaise(s.pricePaise)}</s>
                        </p>
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                          <Tag className="h-3 w-3" />{s.offer.label}: {formatPaise(s.offer.discountPaise)} off
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{formatPaise(s.pricePaise)}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{s.priceSource === 'slot' ? 'Custom slot price' : 'Theatre price'}</p>
                      </>
                    )}
                  </div>

                  {s.blockReason && !s.booking && <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" />Blocked: {s.blockReason}</p>}
                  {s.booking && (
                    <Link to={`/bookings/${s.booking.id}`} className="focus-ring mt-4 flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-3.5 py-3 text-xs transition-colors hover:bg-violet-50 dark:bg-white/[0.05] dark:hover:bg-white/[0.09]">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-zinc-200 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-200">{s.booking.customerName.trim().charAt(0).toUpperCase()}</span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{s.booking.customerName}</span>
                          <span className="text-slate-500">{s.booking.bookingNumber} · {s.booking.guests} guests</span>
                        </span>
                      </span>
                      <StatusBadge status={s.booking.status} map={BOOKING_STATUS_BADGE} />
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

const LOOK: Record<string, { pill: string; dot: string; glow: string }> = {
  open: { pill: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200', dot: 'bg-emerald-500', glow: 'bg-emerald-300 dark:bg-emerald-500/30' },
  held: { pill: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200', dot: 'bg-amber-500', glow: 'bg-amber-300 dark:bg-amber-500/30' },
  booked: { pill: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200', dot: 'bg-violet-500', glow: 'bg-violet-300 dark:bg-violet-500/30' },
  blocked: { pill: 'bg-zinc-100 text-slate-600 dark:bg-white/10 dark:text-slate-300', dot: 'bg-slate-400', glow: 'bg-zinc-300 dark:bg-white/10' },
}
