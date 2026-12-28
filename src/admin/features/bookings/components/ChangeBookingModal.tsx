import { useEffect, useMemo, useState } from 'react'
import { countsKids, kidsRuleText } from '@/lib/guestCount'
import { useKidsRule } from '@/features/site/api'
import { Button, Checkbox, FormField, Input, Modal, Switch, useToast } from '@/admin/components/ui'
import { TheatreSelect } from '@/admin/features/theatres/components/TheatreSelect'
import { formatPaise } from '@/admin/lib/utils/money'
import { useBookingChangeRules, useChangeBooking } from '../api'
import { blockingIssues, onlyOverridable, useQuote, type AddonLine } from '../quote'
import type { BookingDetail } from '../types'
import { bookingErrorMessages } from '../utils'
import type { FoodLine } from '@/schemas/food'
import { AddonPicker } from './AddonPicker'
import { FoodPicker } from './FoodPicker'
import { QuotePanel } from './QuotePanel'
import { SlotPicker } from './SlotPicker'

/** What staff can change here; starts as the booking is now. */
interface Selection {
  theatre: string
  date: string
  /** '' until a slot is picked for a new theatre or date */
  slot: string
  guests: number
  kids: number
  decoration: boolean
  addons: AddonLine[]
  food: FoodLine[]
}

const selectionOf = (b: BookingDetail): Selection => ({
  theatre: b.theatre.id,
  date: b.date,
  slot: b.slot.id,
  guests: b.guests,
  kids: b.kids,
  decoration: b.decoration,
  addons: b.addons.map((a) => ({ addon: a.addon, ...(a.variant && { variant: a.variant }), quantity: a.quantity })),
  food: (b.food ?? []).map((f) => ({ option: f.option, quantity: f.quantity })),
})

/**
 * Change the theatre, date, slot, guests, decoration, add-ons or food, with a live re-price. The advance
 * stays as booked: only the total and the balance change.
 */
export function ChangeBookingModal({ booking, open, onOpenChange }: { booking: BookingDetail; open: boolean; onOpenChange: (o: boolean) => void }) {
  const toast = useToast()
  const save = useChangeBooking()
  const theatreRule = useBookingChangeRules(booking.id, open).data?.theatre
  const [selection, setSelection] = useState(() => selectionOf(booking))
  const [reason, setReason] = useState('')
  const [override, setOverride] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const { theatre, date, slot, guests, kids, decoration, addons, food } = selection

  // kids under 5 count as one guest per 5 (older bookings: kids 3-10, each a full guest)
  const kidsUnder5 = countsKids(booking)
  const kidsRule = useKidsRule()

  useEffect(() => {
    if (open) { setSelection(selectionOf(booking)); setReason(''); setOverride(false); setErrors([]) }
  }, [open, booking])

  const change = (part: Partial<Selection>) => { setSelection((s) => ({ ...s, ...part })); setOverride(false) }
  /** Another theatre or date needs a new slot; back at the booked ones, the booked slot is picked again. */
  const move = (to: { theatre?: string; date?: string }) => {
    const next = { theatre, date, ...to }
    change({ ...next, slot: next.theatre === booking.theatre.id && next.date === booking.date ? booking.slot.id : '' })
  }

  const moving = theatre !== booking.theatre.id || date !== booking.date || slot !== booking.slot.id
  const input = useMemo(() => (open && selection.slot && selection.guests >= 1 ? { ...selection, booking: booking.id } : null), [open, selection, booking.id])
  const quote = useQuote(input)
  const q = input ? quote.data : undefined
  const blocking = q ? blockingIssues(q) : []
  const overridable = q ? blocking.length > 0 && onlyOverridable(q) : false
  const belowPaid = q ? q.totalPaise < booking.amountPaidPaise : false
  const kidsInvalid = kids > guests
  const canSave = Boolean(q) && !quote.isFetching && !belowPaid && !kidsInvalid && (blocking.length === 0 || (overridable && override))

  const submit = async () => {
    setErrors([])
    try {
      const { theatre: _t, date: _d, slot: _s, ...extras } = selection
      const r = await save.mutateAsync({ id: booking.id, ...extras, ...(moving && { theatre, date, slot, reason: reason.trim() }), allowOverride: override })
      const d = r.differencePaise
      toast.success('Booking changed', `${d ? `Total ${d > 0 ? 'up' : 'down'} by ${formatPaise(Math.abs(d))}, now ${formatPaise(r.booking.totalPaise)}` : 'Total unchanged'} · balance ${formatPaise(r.booking.balanceDuePaise)}`)
      onOpenChange(false)
    } catch (err) { setErrors(bookingErrorMessages(err)) }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="xl" title="Change booking" description="Re-priced with today's prices. The advance stays as booked; only the balance changes."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={!canSave}>Save changes</Button></>}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Theatre" hint={theatreRule?.note || undefined}>{(f) => <TheatreSelect id={f.id} value={theatre} disabled={!theatreRule?.open} onChange={(id) => move({ theatre: id })} showGuests />}</FormField>
            <FormField label="Date">{(f) => <Input {...f} type="date" value={date} onChange={(e) => e.target.value && move({ date: e.target.value })} />}</FormField>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Slot</legend>
            <SlotPicker theatreId={theatre} date={date} value={slot} onChange={(id) => change({ slot: id })} ownBookingId={booking.id} />
          </fieldset>
          {moving && <FormField label="Reason for moving (optional)">{(f) => <Input {...f} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Customer wants a bigger hall" />}</FormField>}
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Guests (total)">{(f) => <Input {...f} type="number" min={1} value={Number.isNaN(guests) ? '' : guests} onChange={(e) => change({ guests: e.target.valueAsNumber })} />}</FormField>
            <FormField label={kidsUnder5 ? `of which kids under ${kidsRule.underAge}` : 'of which kids (3-10)'} hint={kidsUnder5 ? kidsRuleText(kidsRule) : undefined} error={kidsInvalid ? 'More than the guests' : undefined}>{(f) => <Input {...f} type="number" min={0} value={kids} onChange={(e) => change({ kids: e.target.valueAsNumber || 0 })} />}</FormField>
            <div className="flex items-end pb-1.5"><Switch id="changeDecoration" checked={decoration} onChange={(on) => change({ decoration: on })} label="Decoration" /></div>
          </div>
          <AddonPicker theatreId={theatre} value={addons} onChange={(lines) => change({ addons: lines })} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Food</legend>
            <FoodPicker value={food} booked={booking.food} onChange={(lines) => change({ food: lines })} />
          </fieldset>
        </div>
        <div className="space-y-3 lg:sticky lg:top-0 lg:self-start">
          <QuotePanel title="New price" quote={q} loading={quote.isLoading} error={input ? quote.error : undefined} refreshing={quote.isFetching && Boolean(q)} booking={booking} emptyText="Pick a slot to see the new price." />
          {q && q.notes.length > 0 && <div role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{q.notes.map((n) => <p key={n}>{n}</p>)}</div>}
          {belowPaid && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">The new total is below the {formatPaise(booking.amountPaidPaise)} already paid. Refund the difference first.</p>}
          {overridable && <Checkbox id="changeOverride" checked={override} onChange={(e) => setOverride(e.target.checked)} label="Save anyway (staff override)" />}
          {errors.length > 0 && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{errors.map((m) => <p key={m}>{m}</p>)}</div>}
        </div>
      </div>
    </Modal>
  )
}
