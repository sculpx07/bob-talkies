import { countsKids, kidsRuleText } from '@/lib/guestCount'
import { useKidsRule } from '@/features/site/api'
import { useEffect, useMemo, useState } from 'react'
import { Gift, Sparkles } from 'lucide-react'
import { Button, Checkbox, Modal, QuantityStepper, Switch, useToast } from '@/admin/components/ui'
import { formatPaise } from '@/admin/lib/utils/money'
import { useUpdateExtras } from '../api'
import { blockingIssues, onlyOverridable, useQuote, type AddonLine } from '../quote'
import type { BookingDetail } from '../types'
import { bookingErrorMessages } from '../utils'
import { AddonPicker } from './AddonPicker'
import { QuotePanel } from './QuotePanel'

const linesOf = (b: BookingDetail): AddonLine[] =>
  b.addons.map((a) => ({ addon: a.addon, ...(a.variant && { variant: a.variant }), quantity: a.quantity }))

/** Change guests / decoration / add-ons, with a live re-price against the booking's own slot and coupon. */
export function ExtrasModal({ booking, open, onOpenChange }: { booking: BookingDetail; open: boolean; onOpenChange: (o: boolean) => void }) {
  const toast = useToast()
  const save = useUpdateExtras()
  const [guests, setGuests] = useState(booking.guests)
  const [kids, setKids] = useState(booking.kids)
  const [decoration, setDecoration] = useState(booking.decoration)
  const [addons, setAddons] = useState<AddonLine[]>(linesOf(booking))
  const [override, setOverride] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  // kids under 5 count as one guest per 5 (older bookings: kids 3-10, each a full guest)
  const kidsUnder5 = countsKids(booking)
  const kidsRule = useKidsRule()

  useEffect(() => {
    if (open) {
      setGuests(booking.guests); setKids(booking.kids); setDecoration(booking.decoration)
      setAddons(linesOf(booking)); setOverride(false); setErrors([])
    }
  }, [open, booking])

  const input = useMemo(() => (open && guests >= 1
    ? { theatre: booking.theatre.id, date: booking.date, slot: booking.slot.id, guests, kids, decoration, addons, booking: booking.id }
    : null), [open, guests, kids, decoration, addons, booking])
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
      const r = await save.mutateAsync({ id: booking.id, guests, kids, decoration, addons, allowOverride: override })
      const d = r.differencePaise
      toast.success('Extras updated', d ? `Total ${d > 0 ? 'up' : 'down'} by ${formatPaise(Math.abs(d))}, now ${formatPaise(r.booking.totalPaise)}` : 'Total unchanged')
      onOpenChange(false)
    } catch (err) { setErrors(bookingErrorMessages(err)) }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="xl" icon={<Gift />} tone="fuchsia" title="Change guests & extras" description="Re-priced with today's prices; an applied coupon is kept."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={!canSave}>Save changes</Button></>}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
              <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Guests</p><p className="text-xs text-slate-500 dark:text-slate-400">total</p></div>
              <span className="shrink-0"><QuantityStepper label="guests" min={1} max={200} value={Number.isNaN(guests) ? 1 : guests} onChange={setGuests} /></span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-[#181e34]">
              <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{kidsUnder5 ? `Kids under ${kidsRule.underAge}` : 'Kids (3-10)'}</p><p className="text-xs text-slate-500 dark:text-slate-400">{kidsUnder5 ? `of the guests · ${kidsRuleText(kidsRule).toLowerCase()}` : 'of the guests'}</p></div>
              <span className="shrink-0"><QuantityStepper label="kids" min={0} max={200} value={kids} onChange={setKids} /></span>
            </div>
            <div className="flex items-center gap-3 px-1 sm:col-span-2">
              <Sparkles className="h-5 w-5 shrink-0 text-amber-500" />
              <Switch id="extrasDecoration" checked={decoration} onChange={setDecoration} label="Decoration" />
            </div>
          </div>
          {kidsInvalid && <p className="-mt-3 text-xs font-medium text-red-600">Kids are more than the guests.</p>}
          <AddonPicker theatreId={booking.theatre.id} value={addons} onChange={setAddons} />
        </div>
        <div className="space-y-3">
          <QuotePanel title="New price" quote={q} loading={quote.isLoading} error={input ? quote.error : undefined} refreshing={quote.isFetching && Boolean(q)} compareTotalPaise={booking.totalPaise} />
          {belowPaid && <p className="rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">The new total is below the {formatPaise(booking.amountPaidPaise)} already paid. Refund the difference first.</p>}
          {overridable && <Checkbox id="extrasOverride" checked={override} onChange={(e) => setOverride(e.target.checked)} label="Save anyway (staff override)" />}
          {errors.length > 0 && <div role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">{errors.map((m) => <p key={m}>{m}</p>)}</div>}
        </div>
      </div>
    </Modal>
  )
}
