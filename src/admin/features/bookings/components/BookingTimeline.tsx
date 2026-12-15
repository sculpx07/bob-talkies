import type { ReactNode } from 'react'
import { countsKids } from '@/lib/guestCount'
import { format, parseISO } from 'date-fns'
import { Cake, Clapperboard, Gift, PartyPopper, Sparkles, Tag, Users } from 'lucide-react'
import { occasionLabel } from '@/admin/constants/catalog'
import { formatPaise } from '@/admin/lib/utils/money'
import { formatTime } from '@/admin/lib/utils/date'
import { cn } from '@/admin/lib/utils/cn'
import type { BookingDetail } from '../types'

const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const hoursText = (start: string, end: string) => {
  const mins = minutes(end) - minutes(start)
  if (mins <= 0) return ''
  const h = Math.floor(mins / 60), m = mins % 60
  return `${h ? `${h} hr${h > 1 ? 's' : ''}` : ''}${h && m ? ' ' : ''}${m ? `${m} min` : ''}`
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="mt-0.5 text-[13px] font-medium text-slate-800 dark:text-slate-100">{children}</p>
    </div>
  )
}

function Included({ icon, title, children, className }: { icon: ReactNode; title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex gap-3', className)}>
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
      <div className="min-w-0 text-[13px]">
        <p className="font-semibold text-slate-800 dark:text-slate-100">{title}</p>
        <div className="mt-0.5 space-y-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{children}</div>
      </div>
    </div>
  )
}

/**
 * The show as a timeline: it starts, what is booked in the middle, it ends. A dashed line joins the two stops
 * and the length of the slot sits on the line. Same facts as the old "Booking" grid, laid out as a journey.
 */
export function BookingTimeline({ b }: { b: BookingDetail }) {
  const day = parseISO(b.date)
  const dateText = format(day, 'd MMM yyyy')
  const start = b.slot.startTime
  const end = b.slot.endTime
  const stop = (time: string, label: string) => (
    <div className="grid grid-cols-[4.5rem_1.25rem_1fr] items-start gap-x-3 sm:grid-cols-[5rem_1.25rem_1fr]">
      <div className="text-right">
        <p className="text-[15px] font-bold tabular-nums text-slate-900 dark:text-white">{formatTime(time)}</p>
        <p className="mt-0.5 text-xs text-slate-400">{dateText}</p>
      </div>
      <span aria-hidden="true" className="mx-auto mt-1.5 h-3 w-3 rounded-full bg-[linear-gradient(135deg,#7c3aed,#4f46e5)] ring-4 ring-violet-100 dark:ring-violet-400/20" />
      <div className="min-w-0">
        <p className="text-[15px] font-bold text-slate-900 dark:text-white">{label}</p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{b.theatre.name} · {format(day, 'EEEE')}</p>
        <p className="text-xs text-slate-400">{b.slot.label}</p>
      </div>
    </div>
  )

  const addons = b.addons.map((a) => `${a.name}${a.quantity > 1 ? ` × ${a.quantity}` : ''}`)

  return (
    <div>
      {stop(start, 'Show starts')}

      {/* the rail: a dashed line down the middle column, the length of the slot on it, the booking card beside it */}
      <div className="relative grid grid-cols-[4.5rem_1.25rem_1fr] gap-x-3 sm:grid-cols-[5rem_1.25rem_1fr]">
        <span aria-hidden="true" className="absolute bottom-0 left-[calc(4.5rem+0.75rem+0.625rem)] top-0 -translate-x-1/2 border-l-2 border-dashed border-violet-200 dark:border-violet-400/25 sm:left-[calc(5rem+0.75rem+0.625rem)]" />
        <div className="flex items-center justify-end">
          <span className="text-xs font-medium text-slate-400">{hoursText(start, end)}</span>
        </div>
        <div className="relative z-10 flex items-center justify-center">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-violet-600 dark:bg-[#12172a] dark:text-violet-300"><Clapperboard className="h-4 w-4" aria-hidden="true" /></span>
        </div>
        <div className="my-6 min-w-0">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"><PartyPopper className="h-5 w-5" aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-slate-900 dark:text-white">{b.occasion ? occasionLabel(b.occasion) : 'Booking'}</p>
              <p className="font-mono text-[11px] text-slate-400">{b.bookingNumber}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-zinc-100 pt-5 dark:border-white/[0.06] sm:grid-cols-4">
            <Fact label="Theatre">{b.theatre.name}</Fact>
            <Fact label="Guests"><span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{b.guests}{b.kids ? ` (${b.kids} ${b.kids === 1 ? 'kid' : 'kids'}${countsKids(b) ? ' under 5' : ''})` : ''}</span></Fact>
            <Fact label="Package">{b.package ? b.package.name : 'Theatre price'}</Fact>
            <Fact label="Decoration">{b.package?.decorationIncluded ? 'Included' : b.decoration ? 'Yes' : 'No'}</Fact>
          </div>

          <div className="mt-5 border-t border-zinc-100 pt-5 dark:border-white/[0.06]">
            <p className="text-[13px] font-bold text-slate-900 dark:text-white">What's included</p>
            <div className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {b.package && (
                <Included icon={<Gift />} title={`${b.package.name} package · ${formatPaise(b.package.pricePaise)}`}>
                  <p>{b.package.includedGuests} guests included</p>
                  {(b.package.addons ?? []).map((a) => <p key={a.name}>{a.quantity > 1 ? `${a.quantity} × ${a.name}` : a.name}</p>)}
                  {b.package.inclusions.map((i) => <p key={i}>{i}</p>)}
                </Included>
              )}
              <Included icon={<Sparkles />} title="Decoration">
                <p>{b.package?.decorationIncluded ? 'Included in the package' : b.decoration ? 'Included in this booking' : 'Not added'}</p>
              </Included>
              <Included icon={<Cake />} title="Add-ons" className="sm:col-span-2">
                {addons.length ? <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">{addons.map((a) => <p key={a}>{a}</p>)}</div> : <p>None added</p>}
              </Included>
              {(b.coupon || b.manualDiscount) && (
                <Included icon={<Tag />} title="Discounts">
                  {b.coupon && <p>Coupon {b.coupon.code}: −{formatPaise(b.coupon.discountPaise)}{b.coupon.appliesTo === 'theatre' ? ' (theatre only)' : b.coupon.appliesTo === 'addons' ? ' (add-ons only)' : ''}</p>}
                  {b.manualDiscount && <p>Instant discount: −{formatPaise(b.manualDiscount.discountPaise)}{b.manualDiscount.type === 'percent' ? ` (${b.manualDiscount.value}%)` : ''} · {b.manualDiscount.reason}{b.manualDiscount.by ? `, by ${b.manualDiscount.by.name}` : ''}</p>}
                </Included>
              )}
            </div>
          </div>
        </div>
      </div>

      {stop(end, 'Show ends')}
    </div>
  )
}
