import { useEffect } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, Clapperboard, Clock, PartyPopper, Users } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { Stepper } from '@/components/ui/Stepper'
import { useBooking } from '@/features/booking/state/booking.context'
import { useSlots } from '@/features/booking/hooks/useAvailability'
import { useDraftAutosave } from '@/features/booking/draft'
import { BOOKING_GLASS_CSS } from '@/features/booking/bookingGlassCss'
import { BasicDetailsStep } from '@/features/booking/components/steps/BasicDetailsStep'
import { PaymentStep } from '@/features/booking/components/steps/PaymentStep'
import { FoodStep } from '@/features/booking/components/steps/FoodStep'
import { useBookingFood } from '@/features/booking/hooks/useBookingFood'
import { foodSummary } from '@/features/booking/food'
import { PriceSummary } from '@/features/booking/components/PriceSummary'
import { useFoodMenu, useOccasion, useTheatres } from '@/features/catalog/api'
import { formatTime } from '@/lib/utils/date'
import { PackageBookingProvider } from '@/features/package-booking/PackageBookingProvider'
import { PACKAGE_STEP, PACKAGE_STEPS } from '@/features/package-booking/steps'
import { usePackageById } from '@/features/package-booking/package'
import { PackageHero } from '@/features/package-booking/components/PackageHero'
import { PackageWhenStep } from '@/features/package-booking/components/PackageWhenStep'
import { PackageExtrasStep } from '@/features/package-booking/components/PackageExtrasStep'
import type { Package } from '@/schemas/package'

const PAGE_BACKGROUND = {
  backgroundColor: '#430948',
  backgroundImage: 'radial-gradient(ellipse 48% 18% at 78% 20%, rgba(150,14,128,0.62), rgba(150,14,128,0) 100%), radial-gradient(ellipse 42% 20% at 16% 50%, rgba(122,10,112,0.55), rgba(122,10,112,0) 100%), linear-gradient(180deg, #2a0430 0%, #430948 100%)',
} as const

/**
 * /book/package/:packageId — booking a package (from the Packages page or a theatre's packages).
 * Its own flow, beside /book: its own booking state, steps and screens; it reuses the shared
 * details (with OTP) and payment steps, which work on this flow's state.
 * ?theatre=th-<slug> preselects the theatre.
 */
export default function PackageBookPage() {
  const { packageId = '' } = useParams()
  const [params] = useSearchParams()
  return (
    <PackageBookingProvider packageId={packageId} theatreId={params.get('theatre')}>
      <PackageBooking packageId={packageId} />
    </PackageBookingProvider>
  )
}

function PackageBooking({ packageId }: { packageId: string }) {
  const pkg = usePackageById(packageId)
  const { state, dispatch } = useBooking()
  useDraftAutosave(state) // an unfinished booking is kept as a lead, like /book

  // the food step is left out when nothing is on the menu
  const { hasFood } = useBookingFood()
  const steps = PACKAGE_STEPS.filter((s) => s.step !== PACKAGE_STEP.FOOD || hasFood)
  const stage = Math.max(0, steps.findIndex((s) => s.step === state.step))
  const { step, ...heading } = steps[stage]
  const go = (to: number) => dispatch({ type: 'GO_STEP', step: to })
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [step])

  // the stepper lets the visitor go back, never jump ahead of what is filled in
  const goStage = (i: number) => { if (i < stage) go(steps[i].step) }

  return (
    <>
      <style>{BOOKING_GLASS_CSS}</style>
      <Seo title={pkg ? `Book the ${pkg.name}` : 'Book a package'} description="Book a BOB Talkies celebration package in Hyderabad." canonical={`/book/package/${packageId}`} noindex />
      <div className="min-h-screen pb-24 pt-28 md:pt-32" style={PAGE_BACKGROUND}>
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          {pkg === undefined ? (
            <p className="py-24 text-center text-white/80">Loading the package…</p>
          ) : pkg === null ? (
            <NotAvailable />
          ) : (
            <>
              <div className="mb-6 text-center md:mb-8">
                <AnimatePresence mode="wait">
                  <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3 }}>
                    <p className="font-cursive text-3xl font-semibold text-[#F5C76A] md:text-4xl">{heading.kicker}</p>
                    <h1 className="font-display text-3xl font-bold text-white md:text-5xl">{heading.title}</h1>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mx-auto mb-8 max-w-3xl overflow-x-auto rounded-3xl border border-[#f5d7a1]/40 bg-[linear-gradient(135deg,#5c1535,#7b1a52_60%,#8b1a3a)] px-4 py-4 shadow-[0_14px_36px_rgba(0,0,0,0.35)]">
                <Stepper steps={steps.map(({ id, label }) => ({ id, label }))} currentStep={stage} onStepClick={goStage} />
              </div>

              <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0 space-y-6">
                  {step === PACKAGE_STEP.WHEN && <PackageHero pkg={pkg} date={state.date} />}
                  <div className="book-glass rounded-[2rem] p-5 md:p-8">
                    <AnimatePresence mode="wait">
                      <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                        {step === PACKAGE_STEP.WHEN && <PackageWhenStep pkg={pkg} onDone={() => go(PACKAGE_STEP.DETAILS)} />}
                        {step === PACKAGE_STEP.DETAILS && (
                          <BasicDetailsStep decorationIncluded={Boolean(pkg.decorationIncluded)} askGuests={false} onBack={() => go(PACKAGE_STEP.WHEN)} onDone={() => go(PACKAGE_STEP.EXTRAS)} />
                        )}
                        {step === PACKAGE_STEP.EXTRAS && <PackageExtrasStep pkg={pkg} onBack={() => go(PACKAGE_STEP.DETAILS)} onDone={() => go(steps[stage + 1].step)} nextLabel={hasFood ? 'Continue' : 'Review and pay'} />}
                        {step === PACKAGE_STEP.FOOD && (
                          <>
                            <FoodStep />
                            <div className="mt-7 flex items-center justify-between">
                              <button type="button" onClick={() => go(PACKAGE_STEP.EXTRAS)} className="text-sm font-semibold underline-offset-4 hover:underline">← Back</button>
                              <button type="button" onClick={() => go(PACKAGE_STEP.PAY)} className="rounded-full bg-[linear-gradient(135deg,#f5d7a1,#c9933a)] px-7 py-3 text-sm font-bold !text-[#3d0a24] shadow-lg transition hover:brightness-105">Review and pay</button>
                            </div>
                          </>
                        )}
                        {step === PACKAGE_STEP.PAY && (
                          <div>
                            <h2 className="mb-5 font-display text-3xl font-bold md:text-4xl">Review your booking</h2>
                            <ReviewRows pkg={pkg} onEdit={go} />
                            <PaymentStep />
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                <aside aria-label="Your package booking" className="space-y-4 lg:sticky lg:top-28">
                  <PackageSummary pkg={pkg} />
                  {/* the payment step shows the price itself */}
                  {step !== PACKAGE_STEP.PAY && state.slotId && <PriceSummary />}
                </aside>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}

/** The package and what is chosen so far (sidebar). */
function PackageSummary({ pkg }: { pkg: Package }) {
  const { state } = useBooking()
  const { data: theatres = [] } = useTheatres()
  const { data: slots = [] } = useSlots(state.theatreId, state.date)
  const occasion = useOccasion(state.occasion)
  const theatre = theatres.find((t) => t.id === state.theatreId)
  const slot = slots.find((s) => s.id === state.slotId)
  const rows = [
    { icon: <PartyPopper size={16} />, label: 'Occasion', value: occasion ? `${occasion.emoji} ${occasion.label}` : null },
    { icon: <CalendarDays size={16} />, label: 'Date', value: state.date ? new Date(`${state.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : null },
    { icon: <Users size={16} />, label: 'Guests', value: state.kids ? `${state.guests} + ${state.kids} ${state.kids === 1 ? 'kid' : 'kids'} under 5` : `${state.guests} ${state.guests === 1 ? 'person' : 'people'}` },
    { icon: <Clapperboard size={16} />, label: 'Theatre', value: theatre?.name ?? null },
    { icon: <Clock size={16} />, label: 'Time', value: slot ? `${formatTime(slot.start)} – ${formatTime(slot.end)}` : null },
  ]
  return (
    <div className="overflow-hidden rounded-[2rem] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
      <PackageHero pkg={pkg} date={state.date} compact />
      <ul className="space-y-3 p-5 text-sm">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 text-[#3d0a24]">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6e6ef] text-[#8b1a3a]">{r.icon}</span>
            <span><span className="block text-[11px] font-bold uppercase tracking-wider text-[#7d4555]">{r.label}</span>{r.value ?? <span className="text-[#7d4555]">Not chosen yet</span>}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The review on the payment step, each row with its step to change it. */
function ReviewRows({ pkg, onEdit }: { pkg: Package; onEdit: (step: number) => void }) {
  const { state } = useBooking()
  const { data: theatres = [] } = useTheatres()
  const theatre = theatres.find((t) => t.id === state.theatreId)
  const { data: foodMenu } = useFoodMenu()
  const extras = state.addonIds.length
  const rows = [
    { label: 'Package', value: pkg.name, step: PACKAGE_STEP.WHEN },
    { label: 'Date & theatre', value: theatre ? `${theatre.name} · ${state.date}` : '—', step: PACKAGE_STEP.WHEN },
    { label: 'Booked by', value: state.customerName || '—', step: PACKAGE_STEP.DETAILS },
    { label: 'Extras', value: extras ? `${extras} item(s)` : 'None', step: PACKAGE_STEP.EXTRAS },
    ...(foodMenu?.length ? [{ label: 'Food', value: state.food.length ? foodSummary(state.food, foodMenu) : 'None', step: PACKAGE_STEP.FOOD }] : []),
  ]
  return (
    <dl className="bk-glass-card mb-6 divide-y divide-white/15 overflow-hidden rounded-3xl">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3 px-5 py-3 text-sm">
          <dt className="w-28 shrink-0 text-[11px] font-bold uppercase tracking-wider">{r.label}</dt>
          <dd className="min-w-0 flex-1 truncate font-semibold">{r.value}</dd>
          <button type="button" onClick={() => onEdit(r.step)} className="shrink-0 rounded-full bg-[#f6e6ef] px-3 py-1 text-xs font-semibold text-[#8b1a3a] hover:bg-[#efd3e6]">Edit</button>
        </div>
      ))}
    </dl>
  )
}

function NotAvailable() {
  return (
    <div className="mx-auto max-w-lg rounded-[2rem] bg-white p-8 text-center shadow-xl">
      <h1 className="font-display text-2xl font-bold text-[#3d0a24]">This package is not available online</h1>
      <p className="mt-2 text-sm text-[#7d4555]">It may have been changed or taken off the website. Pick another package, or call us to book it.</p>
      <Link to="/packages" className="mt-5 inline-block rounded-full bg-[#8b1a3a] px-6 py-2.5 text-sm font-semibold text-white">See all packages</Link>
    </div>
  )
}
