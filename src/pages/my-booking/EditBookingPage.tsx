import { kidsAsGuests, kidsRuleText } from '@/lib/guestCount'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, Check, Minus, Plus, Sparkles, Users, UtensilsCrossed } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/EmptyState'
import { PageShell } from '@/components/layout/PageShell'
import { useToast } from '@/components/ui/Toast'
import { useBookingStatus } from '@/features/booking/hooks/useBookingStatus'
import { bookingApi, type BookingEditRequest } from '@/features/booking/api'
import { FoodMenu } from '@/features/booking/components/FoodMenu'
import { useAddons, useFoodMenu, useTheatres } from '@/features/catalog/api'
import { MoveSection, type Place } from '@/features/booking/components/MoveSection'
import { guestRules } from '@/features/booking/slotOptions'
import { useKidsRule, useSiteConfig } from '@/features/site/api'
import { useCustomerSession } from '@/features/auth/session'
import { availabilityKeys, bookingKeys } from '@/lib/api/queryKeys'
import { ApiError } from '@/lib/api/client'
import { formatINR } from '@/lib/utils/currency'
import { formatTime } from '@/lib/utils/date'
import { cn } from '@/lib/utils/cn'
import type { Addon } from '@/schemas/addon'
import type { BookedFood, FoodCategory, FoodLine } from '@/schemas/food'
import type { Booking } from '@/schemas/booking'

/*
 * A customer changes their confirmed booking: theatre, date, time, guests, decoration,
 * add-ons and food, until the slot starts; the theatre only until the hours before it set in
 * Admin → Settings → Booking rules. Nothing is
 * paid here: the advance stays, the new total is shown, and the balance is paid later (online or at the venue).
 */

const CATEGORY_LABELS: Record<string, string> = {
  cake: 'Cakes', decoration: 'Decoration', decor: 'Decor', flowers: 'Flowers', photography: 'Photography', videography: 'Videography',
  food: 'Food & drinks', surprise: 'Surprises', effects: 'Effects', signage: 'Signage', gifts: 'Gifts',
}

const counted = (ids: string[]) => ids.reduce<Record<string, number>>((m, id) => ({ ...m, [id]: (m[id] ?? 0) + 1 }), {})
const toIds = (counts: Record<string, number>) => Object.entries(counts).flatMap(([id, n]) => Array<string>(n).fill(id)).sort()
/** In a fixed order, so the same food always compares equal. */
const foodLines = (food: FoodLine[]): FoodLine[] =>
  food.map(({ option, quantity }) => ({ option, quantity })).sort((a, b) => a.option.localeCompare(b.option))
const NO_FOOD: BookedFood[] = []
const untilText = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''

/** Waits until the value stops changing (so the bill is not re-priced on every tap). */
function useSettled<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

export default function EditBookingPage() {
  const { bookingId = '' } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const session = useCustomerSession()
  const token = session?.token ?? ''
  const { data: booking, isLoading, isError, refetch } = useBookingStatus(bookingId || null)
  const { data: theatres = [] } = useTheatres()
  const { data: site } = useSiteConfig()
  const kidsRule = useKidsRule()

  // the selection being edited, starting from the booking
  const [place, setPlace] = useState<Place | null>(null)
  const [guests, setGuests] = useState<number | null>(null)
  const [decoration, setDecoration] = useState<boolean | null>(null)
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  const [food, setFood] = useState<FoodLine[]>([])
  useEffect(() => {
    if (!booking || counts) return
    setPlace({ theatreId: booking.theatreId, date: booking.date, slotId: booking.slotId })
    setGuests(booking.guests)
    setDecoration(Boolean(booking.decoration))
    setCounts(counted(booking.addonIds))
    setFood(foodLines(booking.food ?? []))
  }, [booking, counts])

  /** Another theatre or date needs a new time; back at the booked ones, the booked time is picked again. */
  const move = (to: { theatreId?: string; date?: string }) => setPlace((p) => {
    if (!p || !booking) return p
    const next = { theatreId: p.theatreId, date: p.date, ...to }
    return { ...next, slotId: next.theatreId === booking.theatreId && next.date === booking.date ? booking.slotId : null }
  })

  const theatre = theatres.find((t) => t.id === place?.theatreId)
  const slots = useQuery({
    queryKey: availabilityKeys.move(bookingId, place?.theatreId ?? '', place?.date ?? ''),
    queryFn: () => bookingApi.moveSlots(bookingId, place!.theatreId, place!.date, token),
    enabled: Boolean(place && token && booking?.canEdit),
    staleTime: 30_000,
  })
  // the picked slot's own guest rules (e.g. a Vibe Hall option), else the theatre's
  const rules = theatre ? guestRules(slots.data?.find((s) => s.id === place?.slotId), theatre) : null
  const { data: addons = [], isLoading: addonsLoading } = useAddons(place?.theatreId)
  const { data: menu = [] } = useFoodMenu()
  const bookedFood = booking?.food ?? NO_FOOD

  // null until a time is picked
  const request = useMemo<BookingEditRequest | null>(() => (place?.slotId && guests !== null && decoration !== null && counts
    ? { theatreId: place.theatreId, date: place.date, slotId: place.slotId, guests, decoration, addonIds: toIds(counts), food: foodLines(food) }
    : null), [place, guests, decoration, counts, food])
  const changed = Boolean(request && booking && JSON.stringify(request) !== JSON.stringify(requestOf(booking)))

  const settled = useSettled(request)
  const preview = useQuery({
    queryKey: ['booking-edit-preview', bookingId, settled],
    queryFn: () => bookingApi.previewEdit(bookingId, settled!, token),
    enabled: Boolean(settled && token && booking?.canEdit),
    placeholderData: (prev) => prev,
    gcTime: 0,
    retry: false,
  })
  const bill = request ? preview.data : undefined
  // the bill shown is for the current selection
  const billReady = Boolean(bill) && settled === request && !preview.isFetching

  const save = useMutation({
    mutationFn: () => bookingApi.editBooking(bookingId, request!, token),
    onSuccess: (updated) => {
      queryClient.setQueryData(bookingKeys.detail(bookingId), updated)
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      queryClient.invalidateQueries({ queryKey: availabilityKeys.all })
      toast('success', 'Booking updated', `New total ${formatINR(updated.totalPaise)} · balance ${formatINR(updated.balancePaise)}.`)
      navigate(`/my-booking/${encodeURIComponent(bookingId)}`)
    },
    onError: (e: Error) => {
      toast('error', 'Could not update the booking', e.message)
      // e.g. the time was just taken: show what is free now
      slots.refetch()
      preview.refetch()
    },
  })

  const byCategory = useMemo(() => {
    const groups = new Map<string, Addon[]>()
    for (const a of addons) {
      // show what can be added now, and anything already on the booking
      if (!(a.isAvailable && !a.isOutOfStock) && !counts?.[a.id]) continue
      groups.set(a.category, [...(groups.get(a.category) ?? []), a])
    }
    return [...groups.entries()]
  }, [addons, counts])

  const setQty = (id: string, n: number) => setCounts((c) => {
    const next = { ...(c ?? {}) }
    if (n <= 0) delete next[id]
    else next[id] = Math.min(n, 10)
    return next
  })

  // kids on the booking stay as booked; every few of them count as one guest (Settings; src/lib/guestCount.ts)
  const kids = booking?.kidsUnder5 ?? 0
  const notCounted = kids - kidsAsGuests(kids, kidsRule)
  // up to the slot's (or theatre's) maximum; guests above its minimum pay the extra-guest price
  const baseMax = rules?.maxGuests ?? theatre?.capacityMax ?? 100
  const max = baseMax + notCounted
  const hasExtra = Boolean(rules && rules.extraGuestPricePaise > 0 && rules.maxGuests > rules.minGuests)
  const decorationPrice = site?.pricing.decorationPricePaise ?? 0

  return (
    <>
      <Seo title="Change Booking" description="Change the theatre, time, guests, add-ons or food of your BOB Talkies booking." noindex />
      <div style={{
        backgroundColor: '#430948',
        backgroundImage: 'radial-gradient(ellipse 48% 18% at 78% 20%, rgba(150,14,128,0.62), rgba(150,14,128,0) 100%), linear-gradient(180deg, #2a0430 0%, #430948 100%)',
        backgroundSize: '100% 1600px, 100% 600px',
        backgroundRepeat: 'repeat-y, no-repeat',
      }}>
        <PageShell>
          <div className="mx-auto max-w-5xl">
            <Link to={`/my-booking/${encodeURIComponent(bookingId)}`} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#f5d7a1] hover:underline">
              <ArrowLeft size={15} /> Back to booking
            </Link>

            {!token ? (
              <Notice title="Please sign in" text="Sign in with your mobile number on My Booking to change this booking." action={<Link to="/my-booking" className="font-bold underline">Go to My Booking</Link>} />
            ) : isLoading ? (
              <Skeleton className="h-80 w-full" rounded="lg" />
            ) : isError || !booking ? (
              <ErrorState title="Booking not found" retry={refetch} />
            ) : !booking.canEdit ? (
              <Notice title="This booking can no longer be changed" text={booking.editNote || 'Message us on WhatsApp for help.'} />
            ) : (
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <h1 className="font-display text-3xl font-bold !text-white md:text-4xl">Change your booking</h1>
                <p className="mt-2 text-sm text-white/80">
                  Booked now: {booking.theatreName} · {new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · {formatTime(booking.slotStart)}
                  {booking.bookingNumber && <> · Booking no. <span className="font-mono">{booking.bookingNumber}</span></>}
                </p>
                <p className="mt-1 text-xs text-[#f5d7a1]">You can make changes until {untilText(booking.editableUntil)}{booking.theatreChange?.open && booking.theatreChange.until ? ` (the theatre until ${untilText(booking.theatreChange.until)})` : ''}. Nothing is charged now: your advance stays the same and you pay the new balance online or at the venue.</p>

                <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                  <div className="space-y-5">
                    {place && (
                      <MoveSection
                        place={place} theatreClosedNote={booking.theatreChange?.note ?? ''} theatres={theatres} slots={slots.data ?? []} loading={slots.isLoading} failed={slots.isError}
                        onMove={move} onPickSlot={(slotId) => setPlace({ ...place, slotId })}
                      />
                    )}

                    {/* guests */}
                    <section className="rounded-3xl bg-[#fff8f9] p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="flex items-center gap-2 font-bold text-[#3d0a24]"><Users size={16} /> Guests</p>
                          <p className="mt-0.5 text-xs text-[#7d4555]">{theatre && rules ? (hasExtra ? `${theatre.name}: the price covers ${rules.minGuests} guests; ${formatINR(rules.extraGuestPricePaise)} for each guest above, up to ${baseMax}.` : `${theatre.name}: the price covers up to ${baseMax} guests.`) : 'Everyone attending, kids included.'}{kids > 0 ? ` Includes ${kids} ${kids === 1 ? 'kid' : 'kids'} under ${kidsRule.underAge}: ${kidsRuleText(kidsRule).toLowerCase()}.` : ''}</p>
                        </div>
                        <Stepper value={guests ?? 1} min={1} max={max} onChange={setGuests} label="guests" />
                      </div>
                    </section>

                    {/* decoration */}
                    <section className="rounded-3xl bg-[#fff8f9] p-5 sm:p-6">
                      <button type="button" role="switch" aria-checked={Boolean(decoration)} onClick={() => setDecoration((d) => !d)} className="flex w-full items-center justify-between gap-4 text-left">
                        <span>
                          <span className="flex items-center gap-2 font-bold text-[#3d0a24]"><Sparkles size={16} /> Theme decoration</span>
                          <span className="mt-0.5 block text-xs text-[#7d4555]">{decorationPrice ? `${formatINR(decorationPrice)}` : 'Balloons, lights and setup'}</span>
                        </span>
                        <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', decoration ? 'bg-[#8b1a3a]' : 'bg-[#e8c9d3]')} aria-hidden="true">
                          <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', decoration ? 'left-[1.375rem]' : 'left-0.5')} />
                        </span>
                      </button>
                    </section>

                    {/* add-ons */}
                    <section className="rounded-3xl bg-[#fff8f9] p-5 sm:p-6">
                      <p className="font-bold text-[#3d0a24]">Add-ons</p>
                      <p className="mt-0.5 text-xs text-[#7d4555]">Some items need notice to prepare: added late, they may not be ready in time.</p>
                      <div className="mt-4 space-y-5">
                        {byCategory.map(([cat, list]) => (
                          <div key={cat}>
                            <p className="mb-2 text-[11px] font-black uppercase tracking-[0.18em] text-[#8b1a3a]">{CATEGORY_LABELS[cat] ?? cat}</p>
                            <ul className="divide-y divide-[#f5d5e0]">
                              {list.map((a) => {
                                const n = counts?.[a.id] ?? 0
                                return (
                                  <li key={a.id} className="flex items-center gap-3 py-2.5">
                                    {a.image ? <img src={a.image} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" /> : <span className="h-11 w-11 shrink-0 rounded-xl bg-[#f5d5e0]" />}
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-sm font-semibold text-[#3d0a24]">{a.cakeName ? `${a.cakeName} (${a.sizeLabel})` : a.name}</p>
                                      <p className="text-xs text-[#7d4555]">{formatINR(a.pricePaise)}{a.leadTimeHours ? ` · needs ${a.leadTimeHours}h notice` : ''}</p>
                                    </div>
                                    {n > 0
                                      ? <Stepper value={n} min={0} max={10} onChange={(v) => setQty(a.id, v)} label={a.name} small />
                                      : <button type="button" onClick={() => setQty(a.id, 1)} className="rounded-full border border-[#8b1a3a] px-3.5 py-1.5 text-xs font-bold text-[#8b1a3a] hover:bg-[#8b1a3a] hover:text-white">Add</button>}
                                  </li>
                                )
                              })}
                            </ul>
                          </div>
                        ))}
                        {addonsLoading && <Skeleton className="h-24 w-full" />}
                        {!addonsLoading && !byCategory.length && <p className="text-sm text-[#7d4555]">No add-ons for this theatre.</p>}
                      </div>
                    </section>

                    {(menu.length > 0 || bookedFood.length > 0) && <FoodSection menu={menu} booked={bookedFood} value={food} onChange={setFood} />}
                  </div>

                  {/* the new bill */}
                  <aside className="rounded-3xl bg-[#fff8f9] p-5 sm:p-6 lg:sticky lg:top-24">
                    <p className="font-bold text-[#3d0a24]">New bill</p>
                    <div className={cn('mt-3 space-y-2 text-sm transition-opacity', preview.isFetching && 'opacity-60')}>
                      {!request ? (
                        <p className="text-[#7d4555]">Pick a time to see the new bill.</p>
                      ) : !bill ? (
                        [1, 2, 3].map((i) => <Skeleton key={i} className="h-4 w-full" />)
                      ) : (
                        <>
                          {bill.lineItems.map((l, i) => (
                            <div key={i} className={cn('flex justify-between gap-3', l.paise < 0 ? 'text-emerald-700' : 'text-[#5b2535]')}>
                              <span>{l.label}</span>
                              <span className="tabular-nums">{l.paise < 0 ? '−' : ''}{formatINR(Math.abs(l.paise))}</span>
                            </div>
                          ))}
                          <div className="mt-2 flex justify-between border-t border-dashed border-[#d9b8e0] pt-2 text-base font-bold text-[#3d0a24]">
                            <span>New total</span><span className="tabular-nums">{formatINR(bill.totalPaise)}</span>
                          </div>
                          {bill.differencePaise !== 0 && (
                            <p className={cn('text-xs', bill.differencePaise > 0 ? 'text-[#b0701c]' : 'text-emerald-700')}>
                              {bill.differencePaise > 0 ? '+' : '−'}{formatINR(Math.abs(bill.differencePaise))} compared with {formatINR(bill.previousTotalPaise)}
                            </p>
                          )}
                          <div className="flex justify-between text-[#5b2535]"><span>Already paid</span><span className="tabular-nums">{formatINR(bill.paidPaise)}</span></div>
                          <div className="flex justify-between font-bold text-[#8b1a3a]"><span>Pay at the venue</span><span className="tabular-nums">{formatINR(bill.balancePaise)}</span></div>
                        </>
                      )}
                    </div>
                    {bill && bill.notes.length > 0 && (
                      <ul className="mt-4 space-y-1.5" role="status">
                        {bill.notes.map((n) => <li key={n} className="rounded-xl bg-[#fdf3dc] px-3 py-2 text-xs text-[#7a5410]">{n}</li>)}
                      </ul>
                    )}
                    {bill && bill.problems.length > 0 && (
                      <ul className="mt-4 space-y-1.5" role="alert">
                        {bill.problems.map((p) => (
                          <li key={p} className="flex gap-2 rounded-xl bg-[#fdecf2] px-3 py-2 text-xs text-[#c2255c]"><AlertCircle size={14} className="mt-0.5 shrink-0" />{p}</li>
                        ))}
                      </ul>
                    )}
                    {request && preview.error && <p className="mt-4 rounded-xl bg-[#fdecf2] px-3 py-2 text-xs text-[#c2255c]">{previewError(preview.error)}</p>}
                    <button
                      type="button"
                      onClick={() => save.mutate()}
                      disabled={!changed || !billReady || !bill || bill.problems.length > 0 || save.isPending}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(107,35,152,0.3)] disabled:opacity-50"
                    >
                      <Check size={16} /> {save.isPending ? 'Saving…' : !request ? 'Pick a time' : changed ? 'Save changes' : 'No changes yet'}
                    </button>
                    <p className="mt-2 text-center text-[11px] text-[#7d4555]">No payment now. Pay the balance online later or at the venue.</p>
                  </aside>
                </div>
              </motion.div>
            )}
          </div>
        </PageShell>
      </div>
    </>
  )
}

/** The booking as it is now, as an edit request (what `request` is compared with). */
const requestOf = (b: Booking): BookingEditRequest => ({
  theatreId: b.theatreId, date: b.date, slotId: b.slotId, guests: b.guests, decoration: Boolean(b.decoration), addonIds: [...b.addonIds].sort(), food: foodLines(b.food ?? []),
})

/** Food on the booking; the whole menu opens on request (it is long). */
function FoodSection({ menu, booked, value, onChange }: { menu: FoodCategory[]; booked: BookedFood[]; value: FoodLine[]; onChange: (food: FoodLine[]) => void }) {
  const [open, setOpen] = useState(false)
  const count = value.reduce((sum, l) => sum + l.quantity, 0)
  return (
    <section className="rounded-3xl bg-[#fff8f9] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-bold text-[#3d0a24]"><UtensilsCrossed size={16} /> Food &amp; drinks</p>
          <p className="mt-0.5 text-xs text-[#7d4555]">{count ? `${count} ${count === 1 ? 'item' : 'items'} on your booking` : 'Nothing ordered yet'}</p>
        </div>
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="rounded-full border border-[#8b1a3a] px-4 py-1.5 text-xs font-bold text-[#8b1a3a] hover:bg-[#8b1a3a] hover:text-white">
          {open ? 'Close menu' : count ? 'Change food' : 'Add food'}
        </button>
      </div>
      {open && <div className="mt-5 text-[#3d0a24]"><FoodMenu tone="light" menu={menu} booked={booked} value={value} onChange={onChange} /></div>}
    </section>
  )
}

function previewError(e: unknown): string {
  if (e instanceof ApiError && e.status === 401) return 'Your sign-in has expired. Sign in again on My Booking.'
  return (e as Error)?.message || 'Could not price the change.'
}

function Stepper({ value, min, max, onChange, label, small }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string; small?: boolean }) {
  const size = small ? 'h-8 w-8' : 'h-10 w-10'
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={cn(size, 'flex items-center justify-center rounded-full border border-[#d9b8e0] text-[#8b1a3a] disabled:opacity-40')}><Minus size={14} /></button>
      <span className={cn('w-8 text-center font-bold tabular-nums text-[#3d0a24]', small ? 'text-sm' : 'text-lg')} aria-live="polite">{value}</span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={cn(size, 'flex items-center justify-center rounded-full border border-[#d9b8e0] text-[#8b1a3a] disabled:opacity-40')}><Plus size={14} /></button>
    </div>
  )
}

function Notice({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-[#fff8f9] p-8 text-center">
      <p className="font-display text-2xl font-bold text-[#3d0a24]">{title}</p>
      <p className="mt-2 text-sm text-[#5b2535]">{text}</p>
      {action && <p className="mt-4 text-sm text-[#8b1a3a]">{action}</p>}
    </div>
  )
}
