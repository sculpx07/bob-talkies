import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Pencil, Users, CalendarDays, Clapperboard, Share2, Bookmark, BookmarkCheck, Gift, Zap, RotateCcw, Star } from 'lucide-react'
import { referralUrl, shareLink, useMyRewards, useRewardsProgram } from '@/features/rewards/api'
import { SAVED_KEY, SAVED_EVENT } from '@/features/booking/useSavedPlan'
import { useToast } from '@/components/ui/Toast'
import { useSlots } from '@/features/booking/hooks/useAvailability'
import { formatTime } from '@/lib/utils/date'
import { formatINR } from '@/lib/utils/currency'
import { Stepper } from '@/components/ui/Stepper'
import { Seo } from '@/components/seo/Seo'
import { useBooking } from '@/features/booking/state/booking.context'
import { StickyPriceBar } from '@/features/booking/components/StickyPriceBar'
import { TheatreSlotStep } from '@/features/booking/components/steps/TheatreSlotStep'
import { AddonsStep } from '@/features/booking/components/steps/AddonsStep'
import { BasicDetailsStep } from '@/features/booking/components/steps/BasicDetailsStep'
import { CakeStep } from '@/features/booking/components/steps/CakeStep'
import { CelebrationNamesSummary } from '@/features/booking/components/PersonaliseSection'
import { BookingSummaryCard } from '@/features/booking/components/BookingSummaryCard'
import { PaymentStep } from '@/features/booking/components/steps/PaymentStep'
import { useAddons, useCelebration, useTheatres } from '@/features/catalog/api'
import { useDraftAutosave } from '@/features/booking/draft'

/* Occasion, guests and date are chosen on the home page finder, so this booking
   flow starts at the theatre step (index 3). Stages: theatre, basic details,
   cake, add-ons, payment. Step index 5 (celebration details) is retired and skipped,
   so the indexes are 3, 4, 6, 7, 8. There are no packages. */
const FIRST_STEP = 3

// Heading shown above the progress bar for each step
const STEP_HEADINGS: Record<number, { kicker: string; title: string }> = {
  3: { kicker: 'Almost there', title: 'Pick your theatre' },
  4: { kicker: 'Just a few details', title: 'Basic details' },
  6: { kicker: 'Something sweet', title: 'Pick your cake' },
  7: { kicker: 'Make it yours', title: 'Add the finishing touches' },
  8: { kicker: 'Last step', title: 'Review and pay' },
}
const LAST_STEP = 8

const STEPS = [
  { id: 'theatre', label: 'Theatre' },
  { id: 'details', label: 'Basic Details' },
  { id: 'cake', label: 'Cake' },
  { id: 'addons', label: 'Add-ons' },
  { id: 'payment', label: 'Payment' },
]
// internal step index for each stage
const STAGE_STEP = [3, 4, 6, 7, 8]
const stageOf = (step: number) => (step <= 4 ? step - FIRST_STEP : step - FIRST_STEP - 1)

function canProceed(step: number, state: ReturnType<typeof useBooking>['state']): boolean {
  switch (step) {
    case 3: return Boolean(state.theatreId && state.slotId)
    case 6: case 7: return true // cake and add-ons are optional
    case 8: return true
    default: return false // step 4 has its own Next step button
  }
}


export default function BookPage() {
  const { state, dispatch } = useBooking()
  useDraftAutosave(state) // unfinished bookings are kept as leads
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  // BOB Points: the programme rules, and the signed-in customer's balance
  const program = useRewardsProgram()
  const rewardsOn = Boolean(program?.enabled)
  const { data: myRewards } = useMyRewards()
  const [showCakeConfirm, setShowCakeConfirm] = useState(false)
  const [saved, setSaved] = useState(() => {
    try { return Boolean(localStorage.getItem(SAVED_KEY)) } catch { return false }
  })

  // Details chosen on the home page arrive as query params (they win over stale state)
  const occasion = searchParams.get('occasion') ?? state.occasion
  const guests = parseInt(searchParams.get('guests') ?? '') || state.guests
  const date = searchParams.get('date') ?? state.date

  useEffect(() => {
    const qOccasion = searchParams.get('occasion')
    const qGuests = parseInt(searchParams.get('guests') ?? '')
    const qDate = searchParams.get('date')
    const qTheatre = searchParams.get('theatre')
    const qSlot = searchParams.get('slot')
    if (qOccasion && qOccasion !== state.occasion) dispatch({ type: 'SET_OCCASION', occasion: qOccasion })
    if (qGuests && qGuests !== state.guests) dispatch({ type: 'SET_GUESTS', guests: qGuests })
    if (qDate && qDate !== state.date) dispatch({ type: 'SET_DATE', date: qDate })
    // when theatre + slot are pre-selected (coming from theatre detail page), skip step 3 and go straight to Basic Details
    if (qTheatre && qSlot) {
      dispatch({ type: 'SET_THEATRE_SLOT', theatreId: qTheatre, theatreSlug: '', slotId: qSlot })
      dispatch({ type: 'GO_STEP', step: 4 })
    } else if (state.step < FIRST_STEP || qOccasion || qGuests || qDate) {
      dispatch({ type: 'GO_STEP', step: FIRST_STEP })
    }
  }, []) // only on mount


  // every step starts at the top of the page (the details form is long, so the old scroll position would land near the footer)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [state.step])

  const { data: allTheatres = [] } = useTheatres()
  const chosenTheatre = allTheatres.find((t) => t.id === state.theatreId) ?? null

  // data for the "what you picked" summary shown in the bottom bar
  const { data: addonList = [] } = useAddons(state.theatreId, { enabled: Boolean(state.theatreId) })
  const { data: slotList = [] } = useSlots(state.theatreId, state.date)
  const chosenSlot = slotList.find((sl) => sl.id === state.slotId) ?? null
  const chosenAddons = addonList.filter((ad) => state.addonIds.includes(ad.id))
  const hasCakeSelected = chosenAddons.some((ad) => ad.category === 'cake')

  const occasionData = useCelebration(occasion)

  if (!occasion) return <Navigate to="/" state={{ highlightPlan: true }} replace />

  const step = Math.min(Math.max(state.step, FIRST_STEP), LAST_STEP)
  const visibleSteps = STEPS
  const prettyDate = date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : null

  const chosenOccasionLabel = occasionData ? `${occasionData.emoji} ${occasionData.label}` : '—'
  const reviewRows: Array<{ label: string; value: string; step: number }> = [
    { label: 'Occasion', value: chosenOccasionLabel, step: 0 },
    { label: 'Guests', value: state.kids > 0 ? `${state.guests} + ${state.kids} kids` : String(state.guests), step: 1 },
    { label: 'Date', value: prettyDate ?? '—', step: 2 },
    { label: 'Theatre & time', value: chosenTheatre ? `${chosenTheatre.name}${chosenSlot ? ` · ${formatTime(chosenSlot.start)}` : ''}` : '—', step: 3 },
    { label: 'Booked by', value: state.customerName || '—', step: 4 },
    { label: 'Decoration', value: state.decoration ? 'Yes' : 'No', step: 4 },
    { label: 'Add-ons & cake', value: chosenAddons.length ? chosenAddons.map((a) => a.name).join(', ') : 'None', step: 6 },
  ]

  const stepContent: Array<React.ReactNode> = [
    null,
    null,
    null,
    <TheatreSlotStep key="theatre" />,
    <BasicDetailsStep
      key="details"
      onBack={() => dispatch({ type: 'GO_STEP', step: 3 })}
      onDone={() => dispatch({ type: 'GO_STEP', step: 6 })}
    />,
    null,
    <CakeStep
      key="cake"
      onBack={() => dispatch({ type: 'GO_STEP', step: 4 })}
      onSkip={() => dispatch({ type: 'GO_STEP', step: 7 })}
    />,
    <AddonsStep key="addons" />,
    <div key="payment">
      <h2 className="mb-5 font-display text-3xl font-bold text-[#3d0a24] md:text-4xl">Review your booking</h2>
      <dl className="mb-6 bk-glass-card divide-y divide-white/15 overflow-hidden rounded-3xl">
        {reviewRows.map((r) => (
          <div key={r.label} className="flex items-center gap-3 px-5 py-3 text-sm">
            <dt className="w-28 shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#7d4555]">{r.label}</dt>
            <dd className="min-w-0 flex-1 truncate font-semibold text-[#3d0a24]">{r.value}</dd>
            <button type="button" onClick={() => (r.step < FIRST_STEP ? navigate('/', { state: { highlightPlan: true } }) : dispatch({ type: 'GO_STEP', step: r.step }))} className="shrink-0 rounded-full bg-[#f6e6ef] px-3 py-1 text-xs font-semibold text-[#8b1a3a] hover:bg-[#efd3e6]">Edit</button>
          </div>
        ))}
      </dl>
      <PaymentStep />
    </div>,
  ]

  function scrollAndBlink(id: string) {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => {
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
    }, 400)
  }

  async function sharePlan() {
    if (!occasion || !date) { toast('info', 'Pick an occasion and date first'); return }
    // signed in: the link carries the customer's own referral code
    const code = rewardsOn ? myRewards?.referral.code : null
    const plan = `occasion=${encodeURIComponent(occasion)}&guests=${guests}&date=${date}`
    const url = code ? `${referralUrl(code)}&${plan}` : `${window.location.origin}/book?${plan}`
    const text = code
      ? `🎬 Book a private theatre at BOB Talkies! ${guests} guests on ${prettyDate}. Use my link and we both earn BOB Points!`
      : `🎬 Book a private theatre at BOB Talkies! ${guests} guests on ${prettyDate}.`
    const result = await shareLink({ title: 'BOB Talkies — Private Theatre', text, url, referralCode: code })
    if (result === 'copied') {
      toast('success', code ? 'Referral link copied!' : 'Link copied!', code ? 'Share it — you both earn BOB Points when they celebrate.' : 'Sign in from My Booking to share your own referral link.')
    }
  }

  function toggleSave() {
    try {
      if (saved) {
        localStorage.removeItem(SAVED_KEY)
        setSaved(false)
        window.dispatchEvent(new Event(SAVED_EVENT))
        toast('info', 'Removed from saved')
      } else {
        localStorage.setItem(SAVED_KEY, JSON.stringify({
          occasion, guests, date, theatreId: state.theatreId, slotId: state.slotId,
          addonIds: state.addonIds, savedAt: Date.now(),
        }))
        setSaved(true)
        window.dispatchEvent(new Event(SAVED_EVENT))
        toast('success', 'Plan saved', 'Tap Saved in the menu bar to see it.')
      }
    } catch {
      toast('error', 'Could not save', 'Your browser blocked saving.')
    }
  }

  function notifyInvalid() {
    if (step === 3) {
      if (!state.theatreId) {
        toast('warning', 'Select a theatre', 'Please choose a theatre to continue.')
        window.scrollTo({ top: 400, behavior: 'smooth' })
      } else {
        toast('warning', 'Select a time slot', 'Please pick a time slot from the theatre card.')
        const cards = document.querySelectorAll<HTMLElement>('article')
        cards[0]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
  }

  function handleNext() {
    if (!canProceed(step, state)) { notifyInvalid(); return }
    // cake description is optional but show a confirm if skipped
    if (step === 6 && hasCakeSelected && !state.customRequest.trim()) {
      setShowCakeConfirm(true)
      return
    }
    dispatch({ type: 'NEXT_STEP' })
  }

  function handleStepperClick(i: number) {
    const targetStep = STAGE_STEP[i]
    if (targetStep > step && !canProceed(step, state)) { notifyInvalid(); return }
    dispatch({ type: 'GO_STEP', step: targetStep })
  }

  function handleBack() {
    if (step <= FIRST_STEP) navigate('/', { state: { highlightPlan: true } })
    else dispatch(step === 6 ? { type: 'GO_STEP', step: 4 } : { type: 'PREV_STEP' })
  }

  return (
    <>
      <style>{`
        /* step card: dark wine glass like the home cards; dark text inside flips to light, inputs stay white */
        .book-glass {
          background: linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(135,0,79,0.30) 45%, rgba(59,0,42,0.42) 100%);
          -webkit-backdrop-filter: blur(14px) saturate(140%); backdrop-filter: blur(14px) saturate(140%);
          box-shadow: 0 12px 34px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.3);
        }
        .book-glass, .book-glass * { color: rgba(255,255,255,0.92); }
        .book-glass :is(h1,h2,h3,h4,strong,legend) { color: #fff; }
        .book-glass [class*="text-[#8b1a3a]"], .book-glass [class*="text-[#c0125a]"], .book-glass [class*="text-[#c2255c]"], .book-glass [class*="text-[#a81a3a]"] { color: #F5C76A !important; }
        .book-glass [class*="bg-white"], .book-glass [class*="bg-white"] *, .book-glass input, .book-glass textarea, .book-glass select, .book-glass [class*="bg-[#fff"], .book-glass [class*="bg-[#fff"] *, .book-glass [class*="bg-[#fdf"], .book-glass [class*="bg-[#fdf"] *, .book-glass [class*="bg-[#faf"], .book-glass [class*="bg-[#faf"] *, .book-glass [class*="bg-[linear-gradient(135deg,#faf"], .book-glass [class*="bg-[linear-gradient(135deg,#faf"] * { color: #3d0a24 !important; }
        .book-glass [class*="bg-white"] [class*="text-[#8b1a3a]"], .book-glass [class*="bg-white"] [class*="text-[#c2255c]"], .book-glass [class*="bg-[#fdf"] [class*="text-[#8b1a3a]"] { color: #8b1a3a !important; }
        .book-glass [class*="bg-[#fce8f0]"], .book-glass [class*="bg-[#fff6f9]"] { background: rgba(255,255,255,0.12) !important; }
        /* glass inputs */
        .book-glass input, .book-glass textarea, .book-glass select, .book-glass [class*="inline-flex"][class*="bg-white"][class*="ring-1"] {
          background: rgba(255,255,255,0.12) !important;
          -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
          border: 0 !important;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.18) !important;
          color: #fff !important;
        }
        .book-glass [class*="inline-flex"][class*="bg-white"][class*="ring-1"], .book-glass [class*="inline-flex"][class*="bg-white"][class*="ring-1"] * { color: #fff !important; }
        .book-glass input:focus, .book-glass textarea:focus, .book-glass select:focus { border-color: #F5C76A !important; box-shadow: 0 0 0 2px rgba(245,199,106,0.3) !important; outline: none; }
        .book-glass :is(div,section,form,label) :is(input,textarea,select):not([type="checkbox"]):not([type="radio"]) { color: #fff !important; }
        .book-glass [class*="bg-white"]:not([class*="inline-flex"]) input, .book-glass [class*="bg-[#fff"] input { background: transparent !important; border: 0 !important; box-shadow: none !important; backdrop-filter: none; color: #3d0a24 !important; }
        .book-glass [class*="bg-white"]:not([class*="inline-flex"]) input::placeholder, .book-glass [class*="bg-[#fff"] input::placeholder { color: #9a85b0 !important; }
        /* coupon box, code field, popular chips, terms row: same glass */
        .book-glass [class*="bg-white/85"], .book-glass [class*="bg-[#fdf6ff]"], .book-glass [class*="bg-white"][class*="border-dashed"] {
          background: rgba(255,255,255,0.10) !important;
          -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.18) !important;
          --tw-ring-shadow: 0 0 #0000 !important;
        }
        .book-glass [class*="border-dashed"] { border-color: rgba(245,199,106,0.55) !important; }
        .book-glass [class*="bg-white/85"] *, .book-glass [class*="bg-[#fdf6ff]"] *, .book-glass [class*="border-dashed"] { color: #fff !important; }
        .book-glass [class*="bg-white/85"] [class*="text-[#8b1a3a]"], .book-glass [class*="bg-white/85"] [class*="font-mono"][class*="text-[#8b1a3a]"] { color: #F5C76A !important; }
        .book-glass [class*="bg-white/85"] input { background: transparent !important; backdrop-filter: none; border: 0 !important; box-shadow: none !important; color: #fff !important; }
        .book-glass [class*="bg-white/85"] input::placeholder { color: rgba(255,255,255,0.5) !important; }
        .book-glass [class*="bg-white/85"] button[class*="bg-[#5c1535]"] { background: linear-gradient(135deg,#f5d7a1,#c9933a) !important; color: #3d0a24 !important; }
        .book-glass [class*="bg-white/85"] button[class*="bg-[#5c1535]"] * { color: #3d0a24 !important; }
        .book-glass [class*="bg-[#fdf6ff]"] a[class][class*="font-semibold"][class*="text-[#8b1a3a]"], .book-glass [class*="bg-[#fdf6ff]"] a[class][class*="text-"], .book-glass [class*="bg-[#fdf6ff]"] a[class][class*="text-"] * { color: #F5C76A !important; }
        .book-glass [class*="bg-[#fdf6ff]"] input[type="checkbox"] { accent-color: #F5C76A; }
        .book-glass [class*="bg-white/85"] button[class*="bg-[#5c1535]"]:disabled { opacity: 0.7; }
        /* OTP pill: glass, visible digits */
        .book-glass [class*="rounded-full"][class*="bg-white"][class*="p-1.5"] { background: rgba(255,255,255,0.12) !important; backdrop-filter: blur(10px); box-shadow: inset 0 1px 0 rgba(255,255,255,0.2) !important; }
        .book-glass input[aria-label="OTP"] { color: #fff !important; background: transparent !important; border: 0 !important; box-shadow: none !important; backdrop-filter: none; -webkit-text-fill-color: #fff; }
        .book-glass input[aria-label="OTP"]::placeholder { color: rgba(255,255,255,0.45) !important; -webkit-text-fill-color: rgba(255,255,255,0.45); }
        .book-glass [class*="bg-emerald-400/20"], .book-glass [class*="bg-emerald-400/20"] * { color: #a7f3d0 !important; }
        /* review + price summary cards: glass */
        .bk-glass-card { background: linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(135,0,79,0.30) 45%, rgba(59,0,42,0.42) 100%); -webkit-backdrop-filter: blur(14px) saturate(140%); backdrop-filter: blur(14px) saturate(140%); box-shadow: 0 12px 34px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.3); }
        .bk-glass-card, .bk-glass-card * { color: rgba(255,255,255,0.92); }
        .bk-glass-card [class*="bg-[#f6e6ef]"], .bk-glass-card [class*="bg-[#fff1d6]"], .bk-glass-card [class*="bg-[#fce8f0]"] { background: rgba(255,255,255,0.12) !important; }
        .bk-glass-card [class*="bg-[#f6e6ef]"] { color: #F5C76A !important; }
        .bk-glass-card [class*="bg-clip-text"] { background-image: linear-gradient(135deg,#f5d7a1,#e0a94a 55%,#c9933a) !important; -webkit-text-fill-color: transparent; color: transparent !important; }
        .bk-glass-card [class*="text-[#8b1a3a]"], .bk-glass-card [class*="text-[#8f6420]"] { color: #F5C76A !important; }
        .bk-glass-card [class*="border-dashed"] { border-color: rgba(255,255,255,0.3) !important; }
        .book-glass select option { color: #3d0a24; background: #fff; }
        .book-glass input[type="checkbox"], .book-glass input[type="radio"] { backdrop-filter: none; }
        .book-glass input::placeholder, .book-glass textarea::placeholder { color: rgba(255,255,255,0.55) !important; }
      `}</style>
      <Seo
        title="Book Your Private Theatre"
        description="Book a private theatre at BOB Talkies in Hyderabad. Customise your celebration step by step."
        canonical="/book"
        noindex
      />
      <div
        className="min-h-screen pt-20 md:pt-28 pb-12"
        style={{
          // same magenta-plum background as the home page
          backgroundColor: '#430948',
          backgroundImage: [
            'radial-gradient(ellipse 48% 18% at 78% 20%, rgba(150,14,128,0.62), rgba(150,14,128,0) 100%)',
            'radial-gradient(ellipse 42% 20% at 16% 50%, rgba(122,10,112,0.55), rgba(122,10,112,0) 100%)',
            'radial-gradient(ellipse 50% 14% at 68% 84%, rgba(140,12,120,0.55), rgba(140,12,120,0) 100%)',
            'radial-gradient(ellipse 36% 8% at 14% 8%, rgba(96,8,92,0.5), rgba(96,8,92,0) 100%)',
            'linear-gradient(180deg, #2a0430 0%, #430948 100%)',
          ].join(','),
          backgroundSize: '100% 1600px, 100% 1600px, 100% 1600px, 100% 1600px, 100% 600px',
          backgroundRepeat: 'repeat-y, repeat-y, repeat-y, repeat-y, no-repeat',
        }}
      >
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          {/* Heading */}
          <motion.div
            initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 text-center md:mb-8"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.3 }}
              >
                <p className="font-cursive text-3xl font-semibold text-[#F5C76A] md:text-4xl">{STEP_HEADINGS[step]?.kicker}</p>
                <h1 className="font-display text-3xl font-bold text-white md:text-5xl">{STEP_HEADINGS[step]?.title}</h1>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Stepper */}
          <div className="mx-auto mb-8 max-w-3xl overflow-x-auto rounded-3xl border border-[#f5d7a1]/40 bg-[linear-gradient(135deg,#5c1535,#7b1a52_60%,#8b1a3a)] px-4 py-4 shadow-[0_14px_36px_rgba(0,0,0,0.35)]">
            <Stepper
              steps={visibleSteps}
              currentStep={stageOf(step)}
              onStepClick={handleStepperClick}
            />
          </div>

          {step >= 4 && step < LAST_STEP && state.serverQuote && (
            <p className="-mt-5 mb-6 text-center text-xs text-white/85">Note: pay only <strong className="text-[#F5C76A]">{formatINR(state.serverQuote.advancePaise)}</strong> advance to reserve</p>
          )}

          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0">
            {/* Step content */}
            <div className={step === 3 ? 'p-1 md:p-2' : 'book-glass rounded-[2rem] p-5 md:p-10'}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  {stepContent[step]}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Back / Continue sit right under the card (cake and add-ons steps only; other steps have their own buttons) */}
            {step >= 6 && step < LAST_STEP && (
              <StickyPriceBar
                onNext={handleNext}
                onBack={handleBack}
                canProceed={canProceed(step, state)}
              onInvalid={notifyInvalid}
                nextLabel={step === 7 ? 'Review and pay' : 'Continue'}
              />
            )}
            </div>

            {/* Your celebration */}
            <motion.aside
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-[2rem] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.3)] backdrop-blur-xl lg:sticky lg:top-28"
              aria-label="Your celebration"
            >
              <div className="relative overflow-hidden bg-[linear-gradient(135deg,#5c1535,#8b1a3a_60%,#d9126a)] p-5 text-white">
                <span className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10 blur-xl" aria-hidden="true" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">Your celebration</p>
                <p className="mt-1 font-display text-2xl font-bold">
                  {occasionData ? `${occasionData.emoji} ${occasionData.label}` : 'Your booking'}
                </p>
              </div>
              <ul className="space-y-3.5 p-5 text-sm">
                <li className="flex items-center gap-3 text-[#3d0a24]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6e6ef] text-[#8b1a3a]"><Users size={16} /></span>
                  <span><span className="block text-[11px] font-bold uppercase tracking-wider text-[#7d4555]">Guests</span>{guests}</span>
                </li>
                <li className="flex items-center gap-3 text-[#3d0a24]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6e6ef] text-[#8b1a3a]"><CalendarDays size={16} /></span>
                  <span><span className="block text-[11px] font-bold uppercase tracking-wider text-[#7d4555]">Date</span>{prettyDate ?? <span className="text-[#7d4555]">Not chosen yet</span>}</span>
                </li>
                <li className="flex items-center gap-3 text-[#3d0a24]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6e6ef] text-[#8b1a3a]"><Clapperboard size={16} /></span>
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#7d4555]">Theatre</span>
                    {chosenTheatre ? chosenTheatre.name : <span className="text-[#7d4555]">Not chosen yet</span>}
                  </span>
                  {step > 3 && (
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'GO_STEP', step: 3 })}
                      className="ml-auto rounded-full bg-[#f6e6ef] px-3 py-1 text-xs font-semibold text-[#8b1a3a] transition-colors hover:bg-[#efd3e6]"
                    >
                      Change
                    </button>
                  )}
                </li>
              </ul>
              <CelebrationNamesSummary />
              {step >= 4 && step < LAST_STEP && <div className="px-4 pb-4"><BookingSummaryCard /></div>}

              {/* Rewards strip */}
              {rewardsOn && program && (() => {
                const pts = myRewards?.balance ?? 0
                const repeatActive = myRewards?.repeatGuest.active ?? false
                // what completing this booking earns (the quote knows a regular customer's bonus)
                const earn = state.serverQuote?.points?.earnPoints ?? program.pointsPerBooking
                return (
                  <div className="mx-4 mb-3 overflow-hidden rounded-2xl border border-[#c9a84c]/30 bg-gradient-to-br from-[#fffaf0] to-[#fdf4f5]">
                    {/* header */}
                    <div className="flex items-center justify-between border-b border-[#c9a84c]/15 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <Gift size={13} className="text-[#c9a84c]" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#c9933a]">BOB Rewards</span>
                      </div>
                      {pts > 0 && (
                        <div className="flex items-center gap-1 rounded-full bg-[#c9a84c]/15 px-2.5 py-0.5">
                          <Star size={9} fill="#c9a84c" stroke="none" />
                          <span className="text-[10px] font-black text-[#8a6010]">{pts} pts</span>
                        </div>
                      )}
                    </div>

                    <ul className="px-4 py-3 space-y-2">
                      {/* 1. Refer & Earn — always first */}
                      <li className="flex items-start gap-2 text-[11px] text-[#5b2535]/80 font-medium">
                        <Users size={11} className="mt-0.5 shrink-0 text-[#c9a84c]" />
                        <span>Refer friends &amp; earn {program.referrerPoints} BOB Points when they celebrate</span>
                      </li>
                      {/* 2. Repeat Guest Offers */}
                      <li className="flex items-start gap-2 text-[11px] font-medium" style={{ color: repeatActive ? '#2a7a4f' : '#5b2535cc' }}>
                        <RotateCcw size={11} className="mt-0.5 shrink-0" style={{ color: repeatActive ? '#34d399' : '#c9a84c' }} />
                        <span>
                          Repeat guest upgrades &amp; offers
                          {repeatActive && <span className="ml-1 text-[9px] font-black text-[#34d399] uppercase tracking-wide">Active ✓</span>}
                        </span>
                      </li>
                      {/* 3. Earn BOB Points */}
                      <li className="flex items-start gap-2 text-[11px] text-[#5b2535]/80 font-medium">
                        <Zap size={11} className="mt-0.5 shrink-0 text-[#c9a84c]" />
                        <span>
                          +{earn} BOB Points when this celebration is completed
                          {pts > 0 && <span className="ml-1 text-[9px] text-[#8a6010] font-black">({pts} in your account)</span>}
                        </span>
                      </li>
                    </ul>

                    <div className="flex items-center justify-between border-t border-[#c9a84c]/15 px-4 py-2">
                      <Link to="/rewards" className="text-[10px] font-black text-[#c9933a] hover:underline">
                        View all rewards →
                      </Link>
                      <button
                        type="button"
                        onClick={sharePlan}
                        className="text-[10px] font-black text-[#8b1a3a] hover:underline"
                      >
                        Share &amp; refer →
                      </button>
                    </div>
                  </div>
                )
              })()}

              <div className="space-y-2.5 border-t border-[#f8dce4] p-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={sharePlan}
                    className="flex items-center justify-center gap-1.5 rounded-full border border-[#5c1535]/25 px-4 py-2.5 text-sm font-semibold text-[#5c1535] transition-colors hover:bg-[#5c1535]/5"
                  >
                    <Share2 size={15} /> Share
                  </button>
                  <button
                    type="button"
                    onClick={toggleSave}
                    aria-pressed={saved}
                    className={`flex items-center justify-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${
                      saved ? 'border-transparent bg-[#5c1535] text-white' : 'border-[#5c1535]/25 text-[#5c1535] hover:bg-[#5c1535]/5'
                    }`}
                  >
                    {saved ? <><BookmarkCheck size={15} /> Saved</> : <><Bookmark size={15} /> Save Details</>}
                  </button>
                </div>
                <Link
                  to="/"
                  state={{ highlightPlan: true }}
                  className="flex items-center justify-center gap-1.5 rounded-full bg-[#f6e6ef] px-4 py-2.5 text-sm font-semibold text-[#8b1a3a] transition-colors hover:bg-[#efd3e6]"
                >
                  <Pencil size={14} /> Edit details
                </Link>
              </div>
            </motion.aside>
          </div>
        </div>
      </div>

      {/* Cake-description skip confirmation */}
      <AnimatePresence>
        {showCakeConfirm && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div className="absolute inset-0 bg-[#1d0a38]/55 backdrop-blur-sm"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowCakeConfirm(false)} />
            <motion.div
              className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)]"
              initial={{ opacity: 0, scale: 0.92, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }} transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            >
              <h3 className="mb-2 font-display text-xl font-bold text-[#3d0a24]">Skip cake description?</h3>
              <p className="mb-5 text-sm leading-relaxed text-[#5b2535]">
                You have selected a cake but haven't described it. Without this, our team may not be able to customise your cake properly.
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCakeConfirm(false)}
                  className="h-12 w-full rounded-full bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] text-sm font-bold text-white shadow-[0_8px_20px_rgba(50,16,95,0.3)]"
                >
                  Let me add it
                </button>
                <button
                  type="button"
                  onClick={() => { setShowCakeConfirm(false); dispatch({ type: 'NEXT_STEP' }) }}
                  className="h-12 w-full rounded-full border border-[#f5d5e0] text-sm font-semibold text-[#8b1a3a] hover:bg-[#fdf6ff]"
                >
                  Continue without it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
