import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Info, Star, Tag, Wallet, X } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Checkbox, DatePicker, FormField, Input, MoneyInput, SegmentedControl, Select, Switch, Textarea, useToast,
} from '@/admin/components/ui'
import { FIELD_LOOK, Panel, Step } from '../components/FormCards'
import { cn } from '@/admin/lib/utils/cn'
import { OCCASIONS } from '@/admin/constants/catalog'
import { useTheatreOptions } from '@/admin/features/theatres/api'
import { TheatreSelect } from '@/admin/features/theatres/components/TheatreSelect'
import { formatDate, todayISO } from '@/admin/lib/utils/date'
import { formatPaise, paiseToRupees, rupeesToPaise } from '@/admin/lib/utils/money'
import { useCreateBooking } from '../api'
import { MANUAL_PAYMENT_METHODS, SOURCE_LABELS, STAFF_BOOKING_SOURCES, STAFF_PAYMENT_METHOD_OPTIONS } from '../constants'
import { AddonPicker } from '../components/AddonPicker'
import { QuotePanel } from '../components/QuotePanel'
import { SlotPicker } from '../components/SlotPicker'
import { useDaySchedule } from '@/admin/features/slots/api'
import { blockingIssues, onlyOverridable, useQuote, type AddonLine } from '../quote'
import { bookingErrorMessages } from '../utils'
import { formIssues, logForm } from '../formIssues'
import { useConvertLead, useLead } from '@/admin/features/leads/api'
import { errorMessage } from '@/admin/lib/api/errors'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { PackagePicker } from '../components/PackagePicker'
import { usePackageOptions } from '@/admin/features/packages/api'
import { includedAddonsOf, isPackageAtTheatre } from '@/admin/features/packages/utils'
import { packageExtraPeople, packageLimits } from '@/lib/packagePeople'
import { countedGuests, guestCountSummary, kidsRuleText } from '@/lib/guestCount'
import { useKidsRule } from '@/features/site/api'
import { packageMoreGuests, theatreMoreGuests, useMoreGuests } from '@/lib/moreGuests'
import { MoreGuestsConfirm } from '../components/MoreGuestsConfirm'
import { InstantDiscountCard } from '../components/InstantDiscountCard'
import { discountDraftSchema, discountForBooking, discountForQuote, EMPTY_DISCOUNT } from '../manualDiscount'

const STAFF_SOURCES = STAFF_BOOKING_SOURCES

const schema = z
  .object({
    theatre: z.string().min(1, 'Pick a theatre'),
    date: z.string().min(1, 'Pick a date'),
    slot: z.string().min(1, 'Pick a slot'),
    /** people aged 5 and above (the kids rule's age, Settings); the booking's guests = people + kids */
    people: z.number({ error: 'Enter people' }).int().min(1, 'At least 1'),
    kids: z.number({ error: 'Enter a number' }).int().min(0),
    decoration: z.boolean(),
    /** '' = theatre price, no package */
    package: z.string(),
    addons: z.array(z.object({ addon: z.string(), variant: z.string().optional(), quantity: z.number() })),
    couponCode: z.string(),
    usePoints: z.boolean(),
    name: z.string().trim().min(2, 'Enter the customer name').max(100),
    mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
    email: z.string().trim().toLowerCase().email('Enter a valid email').or(z.literal('')),
    occasion: z.string().min(1, 'Pick the occasion'),
    consentWhatsapp: z.boolean(),
    specialInstructions: z.string().trim().max(1000),
    cakeRequest: z.string().trim().max(400),
    addonRequest: z.string().trim().max(400),
    internalNotes: z.string().trim().max(2000),
    source: z.enum(STAFF_SOURCES),
    mode: z.enum(['confirm', 'hold']),
    recordPayment: z.boolean(),
    payAmount: z.number().positive('Must be more than 0').or(z.nan()),
    payMethod: z.enum(MANUAL_PAYMENT_METHODS),
    payReference: z.string().trim().max(100),
    allowOverride: z.boolean(),
    discount: discountDraftSchema,
  })
  .superRefine((v, ctx) => {
    if (v.recordPayment && Number.isNaN(v.payAmount)) ctx.addIssue({ code: 'custom', path: ['payAmount'], message: 'Enter the amount received' })
  })
type FormValues = z.infer<typeof schema>

const num = { valueAsNumber: true } as const

/** Phone / WhatsApp / walk-in booking with a live quote. ?theatre=&date=&slot=&package= pre-fill it (e.g. from the board). */
export default function NewBookingPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const theatres = useTheatreOptions()
  const packages = usePackageOptions()
  const create = useCreateBooking()
  // ?lead=<id>: booking for an enquiry; the lead is marked converted once saved
  const leadId = params.get('lead') ?? ''
  const leadQuery = useLead(leadId)
  const convertLead = useConvertLead()
  const { can } = useAuth()
  const mayDiscount = can(PERMISSIONS.BOOKINGS_DISCOUNT)
  const lead = leadQuery.data?.lead
  const [couponText, setCouponText] = useState('')
  const [submitErrors, setSubmitErrors] = useState<string[]>([])

  const { register, control, handleSubmit, watch, setValue, getValues, getFieldState, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      theatre: params.get('theatre') ?? '', date: params.get('date') ?? todayISO(), slot: params.get('slot') ?? '',
      people: 2, kids: 0, decoration: !params.get('package'), package: params.get('package') ?? '', addons: [], couponCode: '', usePoints: false,
      name: '', mobile: '', email: '', occasion: '', consentWhatsapp: true,
      specialInstructions: '', cakeRequest: '', addonRequest: '', internalNotes: '',
      source: 'phone', mode: 'confirm', recordPayment: true, payAmount: NaN, payMethod: 'cash', payReference: '', allowOverride: false,
      discount: EMPTY_DISCOUNT,
    },
  })

  const [theatreId, date, slot, people, decoration, addons, couponCode, mode, recordPayment, allowOverride, mobile, usePoints, packageId, discount] =
    watch(['theatre', 'date', 'slot', 'people', 'decoration', 'addons', 'couponCode', 'mode', 'recordPayment', 'allowOverride', 'mobile', 'usePoints', 'package', 'discount'])
  // regular-customer discount: once a full mobile number is typed
  const customerMobile = /^[6-9]\d{9}$/.test(mobile?.trim() ?? '') ? mobile.trim() : undefined
  const theatre = theatres.data?.find((t) => t.id === theatreId)
  // the chosen package: brings decoration and its add-ons at no charge
  const chosenPackage = packages.data?.find((p) => p.id === packageId)
  const decorationInPackage = Boolean(chosenPackage?.decorationIncluded)
  // every booking counts kids under 5 as one guest per 5 (src/lib/guestCount.ts)
  const kids = watch('kids')
  const kidsCount = Number.isFinite(kids) ? Math.max(0, kids) : 0
  // asked like the website: people (the age and above) and kids; the booking's guests are both together
  const peopleCount = Number.isFinite(people) ? Math.max(0, people) : 0
  const guests = peopleCount >= 1 ? peopleCount + kidsCount : 0
  const kidsRule = useKidsRule() // Settings → Booking rules
  const counted = guests >= 1 ? countedGuests(guests, kidsCount, kidsRule) : 0
  // the price covers up to the maximum: the slot's (the theatre's unless the slot sets its own), or the
  // people the package includes. Above it (each charged, where the theatre or package allows) only once
  // staff say yes (src/lib/moreGuests.ts)
  const day = useDaySchedule(theatreId, date) // same data as the slot picker (cached)
  const pickedSlot = day.data?.slots.find((s) => s.id === slot)
  const limits = chosenPackage ? packageLimits(chosenPackage) : null
  const baseMax = limits ? limits.included : pickedSlot?.maxGuests ?? theatre?.capacityMax ?? 0
  const moreOffer = limits ? packageMoreGuests(limits) : theatre ? theatreMoreGuests(theatre, baseMax, pickedSlot) : null
  const more = useMoreGuests(moreOffer, baseMax, counted)
  const { decline: resetMore } = more
  useEffect(() => { resetMore() }, [theatreId, slot, packageId]) // eslint-disable-line react-hooks/exhaustive-deps
  const guestLimit = theatre ? more.limit : undefined
  const tooManyGuests = Boolean(guestLimit && counted > guestLimit)
  // how the group counts, live (same line as the website's booking and package steps)
  const unit = chosenPackage ? 'person' : 'guest'
  const countSummary = guestLimit && guests >= 1 ? guestCountSummary(peopleCount, kidsCount, guestLimit, kidsRule, unit) : null
  const extraPeople = limits && guests >= 1 ? packageExtraPeople(peopleCount, kidsCount, { ...limits, max: more.limit }, kidsRule) : 0
  const packageAddons = useMemo(() => includedAddonsOf(chosenPackage), [chosenPackage])
  const [custName, occasion] = watch(['name', 'occasion'])
  const pkg = packages.data?.find((p) => p.id === packageId)

  const manualDiscount = mayDiscount ? discountForQuote(discount) : undefined
  const quoteInput = useMemo(() => (
    theatreId && date && slot && guests >= 1
      ? {
          theatre: theatreId, date, slot, guests, decoration, addons,
          kids: kidsCount,
          ...(packageId && { package: packageId }),
          ...(manualDiscount && { manualDiscount }),
          ...(couponCode && { couponCode }),
          ...(customerMobile && { customerMobile, ...(usePoints && { usePoints: true }) }),
        }
      : null
  ), [theatreId, date, slot, guests, kidsCount, decoration, addons, packageId, manualDiscount?.type, manualDiscount?.value, couponCode, customerMobile, usePoints]) // eslint-disable-line react-hooks/exhaustive-deps
  const quote = useQuote(quoteInput)
  const q = quoteInput ? quote.data : undefined

  // pre-fill the customer from the enquiry (fields staff already typed are left alone)
  useEffect(() => {
    if (!lead) return
    const fill = (field: 'name' | 'mobile' | 'email' | 'occasion', value: string) => {
      if (value && !getFieldState(field).isDirty) setValue(field, value)
    }
    fill('name', lead.name)
    fill('mobile', lead.mobile)
    fill('email', lead.email)
    fill('occasion', lead.occasion)
    setValue('consentWhatsapp', lead.consentWhatsapp)
    if ((STAFF_SOURCES as readonly string[]).includes(lead.source)) setValue('source', lead.source as (typeof STAFF_SOURCES)[number])
    if (lead.message && !getFieldState('internalNotes').isDirty) setValue('internalNotes', `From enquiry: ${lead.message}`)
  }, [lead?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // the payment defaults to the advance until staff type their own amount
  useEffect(() => {
    if (q && !getFieldState('payAmount').isDirty) setValue('payAmount', Number(paiseToRupees(q.advancePaise)))
  }, [q?.advancePaise]) // eslint-disable-line react-hooks/exhaustive-deps

  const blocking = q ? blockingIssues(q) : []
  const overridable = q ? blocking.length > 0 && onlyOverridable(q) : false
  const couponProblem = q?.coupon && !q.coupon.applied ? `Coupon ${q.coupon.code} cannot be used: ${q.coupon.reason}` : null
  const canSubmit = Boolean(q) && !quote.isFetching && !couponProblem && !tooManyGuests && (blocking.length === 0 || (overridable && allowOverride))

  const LOG = 'new-booking'
  const submit = handleSubmit(async (v) => {
    setSubmitErrors([])
    logForm(LOG, 'sending', { theatre: v.theatre, date: v.date, slot: v.slot, mode: v.mode, total: q?.totalPaise })
    try {
      const booking = await create.mutateAsync({
        theatre: v.theatre, date: v.date, slot: v.slot, guests: v.people + v.kids, kids: v.kids, decoration: v.decoration || decorationInPackage, addons: v.addons,
        ...(v.package && { package: v.package }),
        ...(mayDiscount && discountForBooking(v.discount) && { manualDiscount: discountForBooking(v.discount) }),
        ...(v.couponCode && { couponCode: v.couponCode }),
        ...(v.usePoints && q?.points?.used && { usePoints: true }),
        customer: { name: v.name, mobile: v.mobile, email: v.email },
        occasion: v.occasion, consentWhatsapp: v.consentWhatsapp,
        specialInstructions: v.specialInstructions, cakeRequest: v.cakeRequest, addonRequest: v.addonRequest, internalNotes: v.internalNotes,
        source: v.source, mode: v.mode, allowOverride: v.allowOverride,
        ...(v.recordPayment && { payment: { amountPaise: rupeesToPaise(v.payAmount) ?? 0, method: v.payMethod, ...(v.payReference && { reference: v.payReference }) } }),
      })
      logForm(LOG, 'saved', { id: booking.id, bookingNumber: booking.bookingNumber, status: booking.status })
      toast.success(`${booking.bookingNumber} ${booking.status === 'CONFIRMED' ? 'confirmed' : 'created, slot held'}`)
      if (leadId) {
        await convertLead.mutateAsync({ id: leadId, booking: booking.id })
          .then(() => toast.success('Enquiry marked as converted'))
          .catch((err) => toast.info('Booking saved, but the enquiry was not marked converted', errorMessage(err)))
      }
      navigate(`/bookings/${booking.id}`, { replace: true })
    } catch (err) {
      console.error(`[${LOG}] the server refused it`, err)
      setSubmitErrors(bookingErrorMessages(err))
      quote.refetch()
    }
  }, (invalid) => {
    // the form's own checks failed: say which field, even if it is hidden or shows no message
    const issues = formIssues(invalid)
    console.warn(`[${LOG}] not sent: the form has problems`, issues, invalid)
    setSubmitErrors(['Not saved: fix these first.', ...issues])
  })

  // a package that includes decoration brings it at no charge (switch on, locked); one that does
  // not starts with it off (staff can add it, charged); no package: on, charged
  const choosePackage = (id: string) => {
    setValue('package', id)
    const chosen = packages.data?.find((p) => p.id === id)
    setValue('decoration', chosen ? chosen.decorationIncluded : !id)
  }

  // a new theatre keeps the chosen package only if it is offered there
  const keepPackageIfOffered = (theatre: string) => {
    const chosen = packages.data?.find((p) => p.id === getValues('package'))
    if (chosen && !isPackageAtTheatre(chosen, theatre)) choosePackage('')
  }

  const applyCoupon = () => setValue('couponCode', couponText.trim().toUpperCase())
  const clearCoupon = () => { setValue('couponCode', ''); setCouponText('') }

  return (
    <>
      <PageHeader
        title="New booking"
        description="Phone, WhatsApp or walk-in. The price updates as you choose."
        actions={
          <Link to={lead ? `/leads/${lead.id}` : '/bookings'}>
            <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />} className="!border-0 !bg-white !text-slate-700 !shadow-[0_2px_8px_-2px_rgba(20,19,24,0.12)] hover:!bg-zinc-50 dark:!shadow-none dark:!bg-[#181e34] dark:!text-slate-200 dark:hover:!bg-[#222a46]">Back</Button>
          </Link>
        }
      />
      {lead && (
        <div className="mb-6 rounded-2xl bg-violet-50 px-5 py-3.5 text-sm text-violet-800 dark:bg-violet-500/10 dark:text-violet-200">
          Booking for <strong>{lead.name}</strong>'s enquiry. Their details are filled in, and the enquiry is marked converted when you save.
        </div>
      )}
      <form onSubmit={submit} noValidate className={cn('grid gap-6 lg:grid-cols-3', FIELD_LOOK)}>
        <div className="space-y-10 lg:col-span-2">
          <Step n={1} title="When" done={Boolean(theatreId && date && slot)}>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Theatre" required error={errors.theatre?.message}>
                  {(f) => (
                    <Controller control={control} name="theatre" render={({ field }) => (
                      <TheatreSelect id={f.id} invalid={f.invalid} value={field.value} allLabel="Pick a theatre" showGuests onChange={(id) => { field.onChange(id); setValue('slot', ''); setValue('addons', []); keepPackageIfOffered(id) }} />
                    )} />
                  )}
                </FormField>
                <FormField label="Date" required error={errors.date?.message} hint={date ? formatDate(date) : undefined}>
                  {(f) => (
                    <Controller control={control} name="date" render={({ field }) => (
                      <DatePicker id={f.id} aria-label="Date" value={field.value} invalid={f.invalid} clearable={false} className="!h-9 w-full !rounded-xl" onChange={(v) => { field.onChange(v); setValue('slot', '') }} />
                    )} />
                  )}
                </FormField>
              </div>
              <FormField label="Slot" required error={errors.slot?.message}>
                {() => (
                  <Controller control={control} name="slot" render={({ field }) => (
                    <SlotPicker theatreId={theatreId} date={date} value={field.value} onChange={field.onChange} invalid={Boolean(errors.slot)} />
                  )} />
                )}
              </FormField>
            </div>
          </Step>

          <Step n={2} title="Package" description="Optional. A package's price replaces the theatre price and covers its included guests." done={Boolean(packageId)}>
            <div>
              {theatreId
                ? <PackagePicker theatreId={theatreId} date={date} value={packageId} onChange={choosePackage} />
                : <p className="text-sm text-slate-500">Pick a theatre first.</p>}
            </div>
          </Step>

          <Step n={3} title="Guests & decoration"
              description={theatre ? (chosenPackage ? `The ${chosenPackage.name} is for ${chosenPackage.includedGuests} ${chosenPackage.includedGuests === 1 ? 'person' : 'people'}` : `${theatre.name}: the price covers up to ${baseMax} guests`) : undefined} done={guests >= 1}>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label={`People (${kidsRule.underAge} yrs & above)`} required error={errors.people?.message}>{(f) => <Input {...f} type="number" min={1} {...register('people', num)} />}</FormField>
              <FormField
                label={`Kids (under ${kidsRule.underAge} yrs)`}
                hint={kidsRuleText(kidsRule, unit)}
                error={errors.kids?.message ?? (tooManyGuests && theatre
                  ? `Too many for ${chosenPackage ? `the ${chosenPackage.name}` : theatre.name}: ${counted} counted, up to ${guestLimit}`
                  : undefined)}
              >
                {(f) => <Input {...f} type="number" min={0} {...register('kids', num)} />}
              </FormField>
              <div className="flex items-end pb-1.5">
                <Controller control={control} name="decoration" render={({ field }) => (
                  <Switch id="decoration" checked={decorationInPackage || field.value} disabled={decorationInPackage} onChange={field.onChange} label="Decoration" description={decorationInPackage ? 'Included in the package, no charge' : packageId ? 'Not in this package: switch on to add it, charged' : undefined} />
                )} />
              </div>
            </div>
            {countSummary && (
              <p role="status" aria-live="polite" className={cn('mt-4 rounded-2xl px-4 py-3 text-sm ring-1',
                tooManyGuests
                  ? 'bg-red-50 text-red-800 ring-red-200 dark:bg-red-500/10 dark:text-red-200 dark:ring-red-500/30'
                  : 'bg-sky-50 text-sky-900 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-200 dark:ring-sky-500/30')}>
                <strong>{countSummary.title}</strong>{' · '}{countSummary.detail}
                {extraPeople > 0 && limits && (
                  <span className="block text-xs">{extraPeople} extra {extraPeople === 1 ? 'person' : 'people'} above {limits.included} × {formatPaise(limits.perExtraPaise)} = {formatPaise(extraPeople * limits.perExtraPaise)}</span>
                )}
              </p>
            )}
            {theatre && (
              <div className="mt-4">
                <MoreGuestsConfirm offer={moreOffer} on={more.on} ask={more.ask} onAccept={more.accept} onDecline={more.decline}
                  place={chosenPackage ? `The ${chosenPackage.name}` : theatre.name} unit={chosenPackage ? 'person' : 'guest'} />
              </div>
            )}
          </Step>

          <Step n={4} title="Cakes & add-ons" description="Only what this theatre offers. Out-of-stock items cannot be added." done={addons.length > 0}>
            <div>
              {theatreId
                ? <Controller control={control} name="addons" render={({ field }) => <AddonPicker theatreId={theatreId} value={field.value as AddonLine[]} onChange={field.onChange} included={packageAddons} />} />
                : <p className="text-sm text-slate-500">Pick a theatre first.</p>}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField label="Cake request" hint="Message on the cake, flavour wishes…">{(f) => <Textarea {...f} rows={2} {...register('cakeRequest')} />}</FormField>
                <FormField label="Add-on request">{(f) => <Textarea {...f} rows={2} {...register('addonRequest')} />}</FormField>
              </div>
            </div>
          </Step>

          <Step n={5} title="Customer" done={Boolean(custName && customerMobile && occasion)} last>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Name" required error={errors.name?.message}>{(f) => <Input {...f} {...register('name')} />}</FormField>
                <FormField label="Mobile" required error={errors.mobile?.message}>{(f) => <Input {...f} inputMode="numeric" maxLength={10} placeholder="10 digits" {...register('mobile')} />}</FormField>
                <FormField label="Email" error={errors.email?.message}>{(f) => <Input {...f} type="email" {...register('email')} />}</FormField>
                <FormField label="Occasion" required error={errors.occasion?.message}>{(f) => <Select {...f} placeholder="Pick one" options={OCCASIONS.map((o) => ({ value: o.slug, label: o.label }))} {...register('occasion')} />}</FormField>
                <FormField label="Booked via">{(f) => <Select {...f} options={STAFF_SOURCES.map((s) => ({ value: s, label: SOURCE_LABELS[s] }))} {...register('source')} />}</FormField>
                <div className="flex items-end pb-2">
                  <Controller control={control} name="consentWhatsapp" render={({ field }) => (
                    <Checkbox id="consentWhatsapp" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} label="WhatsApp updates" />
                  )} />
                </div>
              </div>
              <FormField label="Special instructions">{(f) => <Textarea {...f} rows={2} {...register('specialInstructions')} />}</FormField>
              <FormField label="Internal notes" hint="Staff only">{(f) => <Textarea {...f} rows={2} {...register('internalNotes')} />}</FormField>
            </div>
          </Step>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(155deg,#1b1340_0%,#2d1b69_100%)] p-6 text-white shadow-[0_24px_50px_-20px_rgba(76,29,149,0.6)] dark:shadow-none dark:ring-1 dark:ring-white/10">
            <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-fuchsia-500/25 blur-3xl" />
            <p className="relative text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-200/80">Booking summary</p>
            <p className="relative mt-1 font-display text-3xl font-bold tabular-nums">{q ? formatPaise(q.totalPaise) : '—'}</p>
            <div className="relative mt-4 flex flex-wrap gap-1.5 text-xs font-medium">
              <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">{theatre?.name ?? 'No theatre yet'}</span>
              {date && <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">{formatDate(date)}</span>}
              <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">{guests >= 1 ? guests : 0} guests</span>
              {pkg && <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">{pkg.name}</span>}
            </div>
          </div>

          <Panel title="Coupon">
<div>
              {couponCode ? (
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={q?.coupon?.applied ? 'success' : 'warning'}>{couponCode}{q?.coupon?.applied ? ` −${formatPaise(q.coupon.discountPaise)}` : ''}{q?.coupon?.appliesToLabel ? ` on ${q.coupon.appliesToLabel}` : ''}</Badge>
                  <Button size="sm" variant="ghost" leftIcon={<X className="h-4 w-4" />} onClick={clearCoupon}>Remove</Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input aria-label="Coupon code" placeholder="Code" value={couponText} onChange={(e) => setCouponText(e.target.value)} className="font-mono uppercase" leading={<Tag className="h-4 w-4" />}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon() } }} />
                  <Button onClick={applyCoupon} disabled={!couponText.trim()} className="!rounded-full !px-5">Apply</Button>
                </div>
              )}
              {couponProblem && <p className="mt-2 text-xs text-amber-700">{q?.coupon?.reason}. Remove it to continue.</p>}
            </div>
</Panel>

          {mayDiscount && (
            <Controller control={control} name="discount" render={({ field }) => (
              <InstantDiscountCard
                value={field.value}
                onChange={field.onChange}
                errors={{ amount: errors.discount?.amount?.message, reason: errors.discount?.reason?.message }}
                appliedPaise={manualDiscount ? q?.manualDiscount?.discountPaise : undefined}
              />
            )} />
          )}

          {/* BOB Points of the customer typed in (by mobile) */}
          {q?.points?.enabled && customerMobile && (
            <Panel title="BOB Points" description={`Balance ${q.points.balance.toLocaleString('en-IN')} pts · this booking earns ${q.points.earnPoints} pts when completed${q.points.regularBonusPoints ? ` (incl. ${q.points.regularBonusPoints} regular bonus)` : ''}`}>
<div>
                {q.points.usable > 0 ? (
                  <Controller control={control} name="usePoints" render={({ field }) => (
                    <Switch
                      id="usePoints"
                      checked={field.value}
                      onChange={field.onChange}
                      label={field.value && q.points?.used ? `Using ${q.points.used.toLocaleString('en-IN')} pts (−${formatPaise(q.points.discountPaise)})` : `Use ${q.points!.usable.toLocaleString('en-IN')} pts (−${formatPaise(q.points!.usable * q.points!.pointValuePaise)})`}
                      description="Only with the customer's agreement. Points come back if the booking is cancelled or not paid."
                    />
                  )} />
                ) : (
                  <p className="flex items-center gap-2 text-sm text-slate-500"><Star className="h-4 w-4 text-amber-500" />{q.points.balance > 0 ? 'Not enough points for this booking yet.' : 'No points yet.'}</p>
                )}
              </div>
</Panel>
          )}

          <QuotePanel quote={q} loading={quote.isLoading} error={quoteInput ? quote.error : undefined} refreshing={quote.isFetching && Boolean(q)} />

          <Panel title="Save as">
<div className="space-y-4">
              <Controller control={control} name="mode" render={({ field }) => (
                <SegmentedControl label="Save as" fullWidth value={field.value} onChange={field.onChange} options={[{ value: 'confirm', label: 'Confirm now' }, { value: 'hold', label: 'Hold slot' }]} />
              )} />
              <p className="flex items-start gap-2.5 rounded-2xl bg-violet-50 px-4 py-3 text-xs leading-relaxed text-violet-900 dark:bg-violet-500/10 dark:text-violet-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {mode === 'confirm' ? 'Confirmed straight away; the customer gets their pass.' : 'The slot is held for a few minutes while payment is awaited; confirm it from the booking page.'}
              </p>
              <div className="rounded-2xl bg-emerald-50/70 p-4 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:ring-emerald-400/20">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white"><Wallet className="h-[18px] w-[18px]" aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
              <Controller control={control} name="recordPayment" render={({ field }) => (
                <Switch id="recordPayment" checked={field.value} onChange={field.onChange} label="Payment received now" description="Record the money taken at the desk" />
              )} />
                </div>
              </div>
              {recordPayment && (
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-emerald-100 pt-4 dark:border-white/10">
                  <FormField label="Amount" error={errors.payAmount?.message}>{(f) => <MoneyInput {...f} {...register('payAmount', num)} />}</FormField>
                  <FormField label="Method">{(f) => <Select {...f} options={STAFF_PAYMENT_METHOD_OPTIONS} {...register('payMethod')} />}</FormField>
                  <div className="col-span-2"><FormField label="Reference">{(f) => <Input {...f} placeholder="UPI / card ref" {...register('payReference')} />}</FormField></div>
                </div>
              )}
              </div>
              {overridable && (
                <Controller control={control} name="allowOverride" render={({ field }) => (
                  <Checkbox id="allowOverride" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} label="Book anyway (staff override)" description="Only for notice and booking-window rules." />
                )} />
              )}
              {submitErrors.length > 0 && (
                <div role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{submitErrors.map((m) => <p key={m}>{m}</p>)}</div>
              )}
              <Button type="submit" fullWidth size="lg" className="!h-12 !rounded-full !bg-[linear-gradient(135deg,#7c3aed,#4f46e5)] !text-[15px] !font-bold !shadow-[0_14px_28px_-12px_rgba(79,70,229,0.8)] hover:brightness-110 disabled:!opacity-60 dark:!shadow-none" loading={isSubmitting} disabled={!canSubmit || isSubmitting}>
                {mode === 'confirm' ? 'Confirm booking' : 'Hold slot'}{q ? ` · ${formatPaise(q.totalPaise)}` : ''}
              </Button>
              {q && blocking.length > 0 && !overridable && <p className="text-xs text-red-600">Fix the problems in the price panel to continue.</p>}
            </div>
</Panel>
        </div>
      </form>
    </>
  )
}
