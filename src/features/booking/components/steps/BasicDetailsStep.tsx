import { extraChargeText } from '@/features/booking/capacity'
import { trackEvent } from '@/features/tracking/events'
import { guestRules } from '@/features/booking/slotOptions'
import { countedFromCounters, guestCountSummary, kidsRuleText, maxKidsFor, maxPeopleFor } from '@/lib/guestCount'
import { GuestCountLine } from '@/features/booking/components/GuestCountLine'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { CalendarDays, Check, Clapperboard, Clock, MapPin, Minus, MessageSquare, Plus } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { useBooking } from '../../state/booking.context'
import { useSlots } from '../../hooks/useAvailability'
import { CouponStep } from './CouponStep'
import { PersonaliseSection } from '../PersonaliseSection'
import { describeNames, namesSchema, useNameFields } from '../../celebrationNames'
import { Input } from '@/components/ui/Input'
import { formatTime } from '@/lib/utils/date'
import { cn } from '@/lib/utils/cn'
import { useTheatres } from '@/features/catalog/api'
import { useKidsRule, useSiteConfig } from '@/features/site/api'
import { formatINR } from '@/lib/utils/currency'
import { config } from '@/lib/config'
import { useRequestOtp, useVerifyOtp } from '@/features/auth/api'
import { isSignedInAs } from '@/features/auth/session'
import { draftDetails } from '../../draft'
import { useToast } from '@/components/ui/Toast'

/** The details form; `labels` are the names the chosen occasion asks for (e.g. the birthday person). */
const detailsSchema = (labels: string[], namesRequired: boolean) => z.object({
  name: z.string().trim().min(2, 'Please enter the booking name'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit WhatsApp number'),
  email: z.string().trim().email('Enter a valid email address'),
  celebrationNames: namesSchema(labels, namesRequired),
  consentTnC: z.boolean().refine((v) => v === true, { message: 'You must accept the Terms & Conditions' }),
})
type DetailsForm = z.infer<ReturnType<typeof detailsSchema>>

const field = '!rounded-2xl !border-[#f5d5e0] !bg-white !py-3 !text-[#3d0a24] placeholder:!text-[#b0a0c8] hover:!border-[#c58be6] focus:!border-[#c0125a] focus:!ring-2 focus:!ring-[#c0125a]/25'

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-[#3d0a24]">{label}</p>
      <div className="inline-flex items-center rounded-2xl bg-white ring-1 ring-[#f5d5e0]">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Decrease ${label}`} className="flex h-11 w-11 items-center justify-center rounded-l-2xl text-[#8b1a3a] transition-colors hover:bg-[#f6e6ef] disabled:opacity-30">
          <Minus size={16} />
        </button>
        <span className="w-12 text-center text-base font-bold tabular-nums text-[#3d0a24]" aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Increase ${label}`} className="flex h-11 w-11 items-center justify-center rounded-r-2xl text-[#8b1a3a] transition-colors hover:bg-[#f6e6ef] disabled:opacity-30">
          <Plus size={16} />
        </button>
      </div>
    </div>
  )
}

export function BasicDetailsStep({ onBack, onDone, decorationIncluded = false, askGuests = true }: {
  onBack: () => void
  onDone: () => void
  /** package booking: the package brings decoration, so it is not asked (the normal flow never sets this) */
  decorationIncluded?: boolean
  /** package booking: people and kids were chosen on its first step, under the package's rule */
  askGuests?: boolean
}) {
  const { state, dispatch } = useBooking()
  const { toast } = useToast()
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')

  const { data: theatres = [] } = useTheatres()
  const { data: site } = useSiteConfig()
  const kidsRule = useKidsRule()
  const theatre = theatres.find((t) => t.id === state.theatreId)
  const { data: slots = [] } = useSlots(state.theatreId, state.date)
  const slot = slots.find((s) => s.id === state.slotId)
  // the picked slot's rules (a Vibe Hall option can differ from the theatre's): the price covers the
  // minimum, each guest above it up to the maximum pays the extra-guest price (features/booking/capacity.ts)
  const rules = theatre ? guestRules(slot, theatre) : null
  const capacity = rules?.maxGuests ?? 100

  // guests counted: people, and kids as one guest per few of them (Settings; src/lib/guestCount.ts)
  const counted = countedFromCounters(state.guests, state.kids, kidsRule)

  // every theatre is listed on the previous page, so a larger group may have picked a smaller room: trim to fit
  // (not for a package booking: its people and kids were set under the package's own rule)
  useEffect(() => {
    if (!theatre || !askGuests) return
    if (state.guests > capacity) {
      dispatch({ type: 'SET_PEOPLE', guests: capacity })
      if (state.kids > 0) dispatch({ type: 'SET_KIDS', kids: 0 })
    } else if (counted > capacity) {
      dispatch({ type: 'SET_KIDS', kids: maxKidsFor(state.guests, capacity, kidsRule) })
    }
  }, [theatre?.id, capacity]) // eslint-disable-line react-hooks/exhaustive-deps

  // names asked for by the occasion (Admin → Website content → Celebrations)
  const { labels, required: namesRequired } = useNameFields(state.occasion)
  const schema = useMemo(() => detailsSchema(labels, namesRequired), [labels.join('|'), namesRequired]) // eslint-disable-line react-hooks/exhaustive-deps

  const { register, handleSubmit, getValues, watch, formState: { errors } } = useForm<DetailsForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: state.customerName, mobile: state.customerMobile, email: state.customerEmail, celebrationNames: state.celebrationNames ?? [], consentTnC: state.consentTnC },
  })

  // keep the names in the booking (summary, payment) and report what is typed so far, so an
  // unfinished booking is still saved as a lead (see draft.ts)
  useEffect(() => {
    const report = (v: Partial<DetailsForm>) => {
      const names = (v.celebrationNames ?? []).map((n) => n ?? '')
      dispatch({ type: 'SET_CELEBRATION_NAMES', names })
      draftDetails.set({ name: v.name ?? '', mobile: v.mobile ?? '', email: v.email ?? '', names: describeNames(labels, names) })
    }
    report(getValues())
    const sub = watch((v) => report(v as Partial<DetailsForm>))
    return () => sub.unsubscribe()
  }, [watch, getValues, labels.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

  const nameInputs = labels.map((label, i) => ({
    label,
    required: namesRequired,
    registration: register(`celebrationNames.${i}`),
    value: watch(`celebrationNames.${i}`) ?? '',
    error: errors.celebrationNames?.[i]?.message,
  }))

  const requestOtp = useRequestOtp()
  const verify = useVerifyOtp()
  const sending = requestOtp.isPending
  const verifying = verify.isPending

  const sendOtp = (mobile: string) =>
    requestOtp.mutate(mobile, {
      onSuccess: () => { setOtpSent(true); setOtpError('') },
      onError: (e) => setOtpError(e.message),
    })
  const verifyOtp = ({ mobile, code }: { mobile: string; code: string }) =>
    verify.mutate({ mobile, otp: code }, {
      onSuccess: () => {
        dispatch({ type: 'SET_VERIFIED_MOBILE', mobile: getValues('mobile') })
        finish()
      },
      // a wrong code clears the box so it can simply be retyped
      onError: (e) => { setOtpError(e.message); setOtp('') },
    })

  // no Verify button: the code is checked as soon as the 6th digit is entered
  useEffect(() => {
    if (otpSent && otp.length === 6 && !verifying) verifyOtp({ mobile: getValues('mobile'), code: otp })
  }, [otp]) // eslint-disable-line react-hooks/exhaustive-deps

  function save(d: DetailsForm) {
    dispatch({
      type: 'SET_CUSTOMER', name: d.name, mobile: d.mobile, email: d.email,
      instructions: state.specialInstructions, consentTnC: d.consentTnC, consentWhatsapp: state.consentWhatsapp,
    })
  }

  // the details are accepted and the number is verified: no name, number or email goes with the event
  function finish() {
    trackEvent('submit_customer_details', { guests: state.guests + state.kids }, { occasion: state.occasion, theatre: theatre?.name })
    onDone()
  }

  function onFormInvalid() {
    toast('warning', 'Please fill in all required fields', 'Check the highlighted fields below and try again.')
    const fieldOrder = ['name', 'mobile', 'email', 'consentTnC'] as const
    for (const name of fieldOrder) {
      if (!errors[name]) continue
      const el = document.querySelector<HTMLElement>(`[name="${name}"]`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.focus()
        el.style.outline = '3px solid #c0125a'
        el.style.outlineOffset = '3px'
        let on = true, n = 0
        const pulse = setInterval(() => {
          on = !on; n++
          el.style.outlineColor = on ? '#c0125a' : 'transparent'
          if (n >= 5) {
            clearInterval(pulse)
            el.style.outline = ''
            el.style.outlineOffset = ''
          }
        }, 320)
        break
      }
    }
  }

  // "Next step": a number already verified on this device (with its login saved) goes straight on; others get the OTP first
  function onNext(d: DetailsForm) {
    save(d)
    if (state.verifiedMobile === d.mobile && isSignedInAs(d.mobile)) { finish(); return }
    sendOtp(d.mobile)
  }

  const prettyDate = state.date ? format(parseISO(state.date), 'MMMM d, yyyy') : '—'

  return (
    <div>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8b1a3a] hover:underline">
        ← Back
      </button>

      {/* Overview */}
      <div className="rounded-3xl bg-[#fce8f0] p-5">
        <h2 className="mb-3 font-display text-2xl font-bold text-[#3d0a24]">Overview</h2>
        <ul className="grid gap-2.5 text-[15px] text-[#5c1535] sm:grid-cols-2">
          <li className="flex items-center gap-3"><Clapperboard size={17} className="text-[#a81a3a]" />{theatre ? `${theatre.name} Theatre` : '—'}</li>
          <li className="flex items-center gap-3"><MapPin size={17} className="text-[#a81a3a]" />Kukatpally, Hyderabad</li>
          <li className="flex items-center gap-3"><CalendarDays size={17} className="text-[#a81a3a]" />{prettyDate}</li>
          <li className="flex items-center gap-3"><Clock size={17} className="text-[#a81a3a]" />{slot ? `${formatTime(slot.start)} - ${formatTime(slot.end)}` : '—'}</li>
        </ul>
      </div>

      <h3 className="mb-4 mt-7 font-display text-2xl font-bold text-[#3d0a24]">Booking Details</h3>

      <form onSubmit={handleSubmit(onNext, onFormInvalid)} className="space-y-5" noValidate>
        <Input label="Booking Name" required placeholder="Type here" error={errors.name?.message} className={field} {...register('name')} />

        {askGuests && (<>
        <div className="grid gap-5 sm:grid-cols-2">
          <Counter label={`People (${kidsRule.underAge} yrs & above)`} value={state.guests} min={1} max={maxPeopleFor(state.kids, capacity, kidsRule)} onChange={(n) => dispatch({ type: 'SET_PEOPLE', guests: n })} />
          <Counter label={`Kids (under ${kidsRule.underAge} yrs)`} value={state.kids} min={0} max={maxKidsFor(state.guests, capacity, kidsRule)} onChange={(n) => dispatch({ type: 'SET_KIDS', kids: n })} />
        </div>
        {theatre && (
          <div className="-mt-2 space-y-1">
            {/* how the group counts, live: the People counter stays as picked, kids add a guest per full group */}
            <GuestCountLine summary={guestCountSummary(state.guests, state.kids, capacity, kidsRule)}
              extra={rules ? extraChargeText(counted, rules.minGuests, rules.maxGuests, rules.extraGuestPricePaise) : null} />
            <p className="text-xs text-[#7d4555]">
              {theatre.name}{slot?.option ? ` (${slot.option})` : ''} holds up to {capacity} guests. {kidsRuleText(kidsRule)}.
            </p>
          </div>
        )}
        </>)}

        <Input label="WhatsApp Number" required placeholder="Type here" inputMode="numeric" maxLength={10} error={errors.mobile?.message} className={field} {...register('mobile')} />
        <Input label="Email ID" required type="email" placeholder="Type here" error={errors.email?.message} className={field} {...register('email')} />

        {decorationIncluded ? (
          <div className="rounded-xl border border-[#c9a84c]/40 px-3 py-2.5" style={{ background: 'rgba(201,168,76,0.08)' }}>
            <p className="text-sm font-semibold text-[#3d0a24]">✦ Decoration is included in your package</p>
            <p className="text-xs leading-relaxed text-[#c9a84c]">Our team will personalise it for your occasion, at no extra charge.</p>
          </div>
        ) : (
        <div>
          <label htmlFor="decoration" className="mb-1.5 block text-sm font-semibold text-[#3d0a24]">
            Do you want decoration (just {site ? formatINR(site.pricing.decorationPricePaise) : '…'})? <span className="text-[#c2255c]">*</span>
          </label>
          <select
            id="decoration"
            value={state.decoration ? 'yes' : 'no'}
            onChange={(e) => dispatch({ type: 'SET_DECORATION', decoration: e.target.value === 'yes' })}
            className="h-12 w-full rounded-2xl border border-[#f5d5e0] bg-white px-4 text-[15px] text-[#3d0a24] outline-none focus:border-[#c0125a] focus:ring-2 focus:ring-[#c0125a]/25"
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
          <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-[#c9a84c]/40 px-3 py-2.5" style={{ background: 'rgba(201,168,76,0.08)' }}>
            <span className="mt-0.5 text-base leading-none">✦</span>
            <p className="text-xs leading-relaxed text-[#c9a84c]">
              <span className="font-bold">Note:</span> Decorations are fully customisable — our team will personalise them for your occasion.
            </p>
          </div>
        </div>
        )}

        <PersonaliseSection names={nameInputs} />

        <CouponStep embedded />

        <div className="space-y-2 rounded-2xl bg-[#fdf6ff] p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-0.5 h-4 w-4 rounded accent-[#8b1a3a]" {...register('consentTnC')} />
            <span className="text-sm text-[#5b2535]">
              I agree to the <a href="/terms" target="_blank" className="font-semibold text-[#8b1a3a] hover:underline">Terms & Conditions</a> and <a href="/refund-policy" target="_blank" className="font-semibold text-[#8b1a3a] hover:underline">Refund Policy</a>
              <span className="ml-1 text-[#c2255c]" aria-hidden="true">*</span>
            </span>
          </label>
          {errors.consentTnC && <p role="alert" className="text-xs text-[#c2255c]">{errors.consentTnC.message}</p>}
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={state.consentWhatsapp}
              onChange={(e) => dispatch({ type: 'SET_CUSTOMER', name: state.customerName, mobile: state.customerMobile, email: state.customerEmail, instructions: state.specialInstructions, consentTnC: state.consentTnC, consentWhatsapp: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded accent-[#8b1a3a]"
            />
            <span className="text-sm text-[#5b2535]">Send my booking confirmation and updates via WhatsApp</span>
          </label>
        </div>

        {otpSent && (
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-3 rounded-3xl bg-[linear-gradient(135deg,#5c1535,#8b1a3a_60%,#d9126a)] p-5 text-white"
          >
            <p className="flex items-center gap-2 text-sm text-white/90"><MessageSquare size={16} /> Enter the 6-digit OTP sent to your mobile</p>
            <div className="rounded-full bg-white p-1.5">
              <input
                autoFocus
                value={otp} onChange={(e) => { setOtpError(''); setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)) }}
                readOnly={verifying}
                inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="------" aria-label="OTP"
                className="h-11 w-full bg-transparent px-4 text-center font-mono text-xl font-bold tracking-[0.5rem] text-[#5c1535] outline-none placeholder:text-[#d6c5de] read-only:opacity-60"
              />
            </div>
            <p className="text-xs text-white/70" aria-live="polite">
              {verifying
                ? 'Verifying…'
                : `We sent it to your WhatsApp. It is verified automatically once you enter all 6 digits.${config.otpTestCode ? ` Use OTP ${config.otpTestCode} in test mode.` : ''}`}
            </p>
          </motion.div>
        )}
        {otpError && <p role="alert" className="text-sm text-[#c2255c]">{otpError}</p>}
        {state.verifiedMobile && state.verifiedMobile === getValues('mobile') && (
          <p className="flex items-center gap-2 rounded-2xl bg-emerald-400/20 px-4 py-3 text-sm font-semibold text-emerald-200"><Check size={16} /> Mobile verified</p>
        )}

        <button
          type="submit"
          disabled={sending || otpSent}
          className={cn(
            'h-14 w-full rounded-full text-base font-bold text-white shadow-[0_12px_28px_rgba(50,16,95,0.35)] transition-all',
            'bg-[linear-gradient(135deg,#5c1535,#6b1535)] hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60',
          )}
        >
          {sending ? 'Sending OTP…' : otpSent ? 'Enter the OTP above' : 'Next step'}
        </button>
      </form>
    </div>
  )
}
