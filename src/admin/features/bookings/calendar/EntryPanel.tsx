import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Clapperboard, Clock, ExternalLink, Mail, MessageCircle, Phone, Plus, Trash2, Users, X } from 'lucide-react'
import { Button, ConfirmDialog, Drawer, ErrorState, Skeleton, useToast } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate, formatDateTime, formatTime, timeAgo } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'
import { PAYMENT_METHOD_LABELS, SOURCE_LABELS } from '../constants'
import { whatsappLink } from '../utils'
import { errorMessage } from '@/admin/lib/api/errors'
import { useCalendarEntry, useDeleteCalendarEntry } from './api'
import { LOOKS, styleOf } from './looks'
import type { CalendarEntry, CalendarEntryDetail } from './types'

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl bg-slate-50 px-3.5 py-3">
      <span className="mt-0.5 text-violet-600">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="break-words text-sm font-medium text-slate-900">{children}</p>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</h4>
      {children}
    </section>
  )
}

/** "Label: value" lines, skipping empty values. */
function Lines({ rows }: { rows: Array<[string, ReactNode]> }) {
  const shown = rows.filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false)
  if (!shown.length) return null
  return (
    <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
      {shown.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
          <dt className="shrink-0 text-slate-500">{k}</dt>
          <dd className="min-w-0 break-words text-right font-medium text-slate-900">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const who = (e: CalendarEntry) => e.customerName || e.customerMobile || 'Visitor'

const list = (items?: Array<{ name: string; quantity: number }>) => (items ?? []).map((a) => `${a.name}${a.quantity > 1 ? ` ×${a.quantity}` : ''}`).join(', ')

function BookingBody({ d }: { d: CalendarEntryDetail }) {
  return (
    <>
      <Section title="Money">
        <Lines rows={[
          ['Total', formatPaise(d.totalPaise)],
          ['Paid', formatPaise(d.amountPaidPaise)],
          ['Balance due', d.balanceDuePaise ? formatPaise(d.balanceDuePaise) : ''],
          ['Refunded', d.refundedPaise ? formatPaise(d.refundedPaise) : ''],
          ['Coupon', d.coupon ? `${d.coupon.code} (−${formatPaise(d.coupon.discountPaise)})` : ''],
        ]} />
        {Boolean(d.payments?.length) && (
          <ul className="space-y-1.5 pt-1">
            {d.payments!.map((p, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50/70 px-3.5 py-2 text-[13px]">
                <span className="font-medium text-emerald-800">{PAYMENT_METHOD_LABELS[p.method] ?? p.method}{p.reference ? ` · ${p.reference}` : ''}</span>
                <span className="tabular-nums text-emerald-900">{formatPaise(p.amountPaise)} <span className="text-emerald-700/70">· {formatDateTime(p.receivedAt)}</span></span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Celebration">
        <Lines rows={[
          ['Occasion', d.occasion],
          ['Package', d.packageName],
          ['Package includes', list(d.packageAddons)],
          ['Decoration', d.decoration ? 'Yes' : ''],
          ['Add-ons', list(d.addons)],
          ['Food', list(d.food)],
          ['Names', (d.celebrationNames ?? []).map((n) => `${n.label}: ${n.name}`).join(', ')],
          ['Cake', d.cakeRequest],
          ['Add-on request', d.addonRequest],
          ['Instructions', d.specialInstructions],
          ['Staff notes', d.internalNotes],
        ]} />
      </Section>
      <Section title="History">
        <Lines rows={[
          ['Booked via', d.source ? SOURCE_LABELS[d.source] ?? d.source : ''],
          ['Created by', d.createdBy?.name ?? ''],
          ['Marketing source', d.marketingSource],
          ['Created', formatDateTime(d.createdAt)],
          ['Confirmed', d.confirmedAt ? formatDateTime(d.confirmedAt) : ''],
          ['Completed', d.completedAt ? formatDateTime(d.completedAt) : ''],
          ['Cancelled', d.cancellation ? `${formatDateTime(d.cancellation.at)}${d.cancellation.reason ? ` · ${d.cancellation.reason}` : ''}` : ''],
        ]} />
      </Section>
    </>
  )
}

function DraftBody({ d }: { d: CalendarEntryDetail }) {
  return (
    <Section title="What they filled in">
      <Lines rows={[
        ['Reached step', d.step ? String(d.step) : ''],
        ['Occasion', d.occasion],
        ['Decoration', d.decoration ? 'Yes' : ''],
        ['Add-ons picked', d.addonCount ? String(d.addonCount) : ''],
        ['Food picked', d.foodCount ? String(d.foodCount) : ''],
        ['Coupon', d.couponCode],
        ['Message', d.personalMessage],
        ['Marketing source', d.marketingSource],
        ['Last active', `${formatDateTime(d.at)} (${timeAgo(d.at)})`],
      ]} />
    </Section>
  )
}

/** One calendar entry's details in a side panel (fetched when opened), with call / WhatsApp and the next step. */
export function EntryPanel({ entry, onClose }: { entry: CalendarEntry | null; onClose: () => void }) {
  const detail = useCalendarEntry(entry)
  const d = detail.data
  const e = d ?? entry
  const look = e ? LOOKS[styleOf(e)] : null
  const newBooking = e ? `/bookings/new?theatre=${e.theatreId}&date=${e.date}${e.slotId ? `&slot=${e.slotId}` : ''}` : ''
  const remove = useDeleteCalendarEntry()
  const toast = useToast()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const deleteEntry = () => e && remove.mutate(e, {
    onSuccess: () => {
      toast.success('Deleted', `${who(e)}'s attempt is off the calendar.`)
      setConfirmDelete(false)
      onClose()
    },
    onError: (err) => toast.error('Could not delete it', errorMessage(err)),
  })

  const actions = e && (e.type === 'booking' ? (
    <Link to={`/bookings/${e.refId}`} onClick={onClose} className="flex-1"><Button fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>Open booking</Button></Link>
  ) : (
    <>
      {/* the lead's page in Sculpx CRM, else the CRM's leads list (it has not sent this lead's page back yet) */}
      {(d?.crmLeadUrl || d?.crmLeadsUrl) && (
        <a href={d.crmLeadUrl || d.crmLeadsUrl} target="_blank" rel="noreferrer"><Button variant="secondary" rightIcon={<ExternalLink className="h-4 w-4" />}>Open in CRM</Button></a>
      )}
      <Can permission={PERMISSIONS.BOOKINGS_CREATE}>
        <Link to={`${newBooking}${d?.leadId ? `&lead=${d.leadId}` : ''}`} onClick={onClose} className="flex-1"><Button fullWidth leftIcon={<Plus className="h-4 w-4" />}>Book for them</Button></Link>
      </Can>
    </>
  ))

  return (
    <Drawer open={Boolean(entry)} onOpenChange={(o) => !o && onClose()} title={e ? `${who(e)} · ${look?.label}` : 'Details'} className="w-[min(100vw,30rem)]">
      {e && (
        <>
          <header className={cn('relative px-6 pb-5 pt-6', look?.card)}>
            <button type="button" onClick={onClose} aria-label="Close" className="focus-ring absolute right-4 top-4 rounded-full bg-white/20 p-1.5 hover:bg-white/30"><X className="h-4 w-4" /></button>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80">{look?.label}</p>
            <h3 className="mt-1 pr-8 text-xl font-semibold tracking-tight">{who(e)}</h3>
            <p className="mt-0.5 text-sm opacity-85">{e.type === 'draft' ? 'Started booking on the website but did not finish' : e.bookingNumber}</p>
          </header>

          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-2 gap-2.5">
              <Fact icon={<CalendarDays className="h-4 w-4" />} label="Date">{formatDate(e.date)}</Fact>
              <Fact icon={<Clock className="h-4 w-4" />} label="Time">{e.startTime ? `${formatTime(e.startTime)} – ${formatTime(e.endTime)}` : 'Not picked'}</Fact>
              <Fact icon={<Clapperboard className="h-4 w-4" />} label="Theatre">{e.theatreName || '—'}</Fact>
              <Fact icon={<Users className="h-4 w-4" />} label="Guests">{e.guests ?? '—'}{d?.kids ? ` (${d.kids} kids)` : ''}</Fact>
            </div>

            {(e.customerMobile || d?.customerEmail) && (
              <div className="flex flex-wrap items-center gap-2">
                {e.customerMobile && (
                  <>
                    <a href={`tel:+91${e.customerMobile}`}><Button size="sm" variant="secondary" leftIcon={<Phone className="h-4 w-4" />}>{e.customerMobile}</Button></a>
                    <a href={whatsappLink(e.customerMobile)} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary" leftIcon={<MessageCircle className="h-4 w-4" />}>WhatsApp</Button></a>
                  </>
                )}
                {d?.customerEmail && <a href={`mailto:${d.customerEmail}`}><Button size="sm" variant="ghost" leftIcon={<Mail className="h-4 w-4" />}>{d.customerEmail}</Button></a>}
              </div>
            )}

            {detail.error ? (
              <ErrorState error={detail.error} retry={() => detail.refetch()} />
            ) : !d ? (
              <div className="space-y-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 rounded-xl" />)}</div>
            ) : d.type === 'booking' ? <BookingBody d={d} /> : <DraftBody d={d} />}
          </div>

          <footer className="flex items-center gap-2 border-t border-slate-100 px-6 py-4">
            {/* only an attempt that never became a booking can be deleted; real bookings are cancelled */}
            {e.look === 'tried' && (
              <Can permission={PERMISSIONS.BOOKINGS_CANCEL}>
                <Button variant="secondary" aria-label="Delete this attempt" title="Delete this attempt" className="!px-3 text-rose-600 hover:!bg-rose-50" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /></Button>
              </Can>
            )}
            {actions}
          </footer>
          <ConfirmDialog
            open={confirmDelete}
            onOpenChange={setConfirmDelete}
            tone="danger"
            title="Delete this attempt?"
            description={`${who(e)} tried to book ${e.theatreName || 'a theatre'} on ${formatDate(e.date)} but did not finish. It will be removed from the calendar.${e.type === 'draft' ? ' Their lead stays in the CRM.' : ''}`}
            confirmLabel="Delete"
            loading={remove.isPending}
            onConfirm={deleteEntry}
          />
        </>
      )}
    </Drawer>
  )
}
