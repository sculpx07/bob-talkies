import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, MapPin, Phone, Sparkles, PartyPopper, CalendarDays, Users, Clapperboard, ArrowRight } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { ReviewsSection } from '@/components/home/ReviewsSection'
import { CelebrationGallery } from '@/components/home/CelebrationGallery'
import { TheatreFinder } from '@/components/home/TheatreFinder'
import { BobPerks } from '@/components/home/BobPerks'
import { ConcessionBanner } from '@/components/home/ConcessionBanner'
import { InstagramSection } from '@/components/home/InstagramSection'
import { ExperiencePicker } from '@/components/home/ExperiencePicker'
import { ExperienceCategories } from '@/components/home/ExperienceCategories'
import { ExperienceHighlights } from '@/components/home/ExperienceHighlights'
import { VibeHallSpotlight } from '@/components/home/VibeHallSpotlight'
import { VibeHallIntroPopup } from '@/components/home/VibeHallIntroPopup'
import { PersonaliseSurpriseSection } from '@/components/home/PersonaliseSurpriseSection'
import { useBooking } from '@/features/booking/state/booking.context'
import { usePickerDraft } from '@/features/booking/draft'
import { useToast } from '@/components/ui/Toast'
import { OfferTicket } from '@/components/ui/OfferTicket'
import { PartyDatePicker } from '@/components/ui/PartyDatePicker'
import { SectionReveal } from '@/components/home/SectionReveal'
import { PartySelect } from '@/components/ui/PartySelect'
import { PartyCounter } from '@/components/ui/PartyCounter'
import { FeaturedTheatres } from '@/components/ui/FeaturedTheatres'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card, CardBody } from '@/components/ui/Card'
import { PriceTag } from '@/components/ui/PriceTag'
import { Skeleton, TheatreCardSkeleton } from '@/components/ui/Skeleton'
import { Section, SectionHeader } from '@/components/layout/PageShell'
import { useOccasionOptions } from '@/features/catalog/api'
import { HeroBackdropImage } from '@/components/home/HeroBackdropImage'
import { useOffers, useTheatres } from '@/features/catalog/api'
import { useCallNumbers, useContact, useSiteConfig, useWhatsappNumber } from '@/features/site/api'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { GoogleRatingBadge } from '@/components/ui/GoogleRatingBadge'


const HERO_WORDS = [
  'Celebrations', 'Sports Nights', 'Movie Premieres',
  'Fan Screenings', 'Teaser Launches', 'Movie Marathons', 'Family Movie Nights',
  'Karaoke Nights', 'Date Nights', 'Proposal Moments',
  "Friends' Reunions", 'Corporate Events', 'Private Screenings',
  'Music Experiences', 'Grand Gatherings', 'Vibe Hall Events',
]

const CEL_ROW1 = [
  { label: 'Birthday',         sub: 'Celebrate', img: '/Images/occasions/birthday.webp',          overlay: 'from-[#a855f7]/80' },
  { label: 'Anniversary',      sub: 'Book for',  img: '/Images/occasions/anniversary.webp',       overlay: 'from-[#ec4899]/80' },
  { label: 'Bride to Be',      sub: 'Book for',  img: '/Images/occasions/bride-to-be.webp',       overlay: 'from-[#db2777]/80' },
  { label: 'Proposal',         sub: 'Book for',  img: '/Images/occasions/proposal.webp',           overlay: 'from-[#9b1a3a]/80' },
  { label: 'Will You Marry Me',sub: 'Book for',  img: '/Images/Romantic-proposal.webp', overlay: 'from-[#7c3aed]/80' },
  { label: 'Date Night',       sub: 'Book for',  img: '/Images/occasions/date-night.webp',        overlay: 'from-[#be185d]/80' },
  { label: '1st Birthday',     sub: 'Celebrate', img: '/Images/occasions/first-birthday.webp',    overlay: 'from-[#f59e0b]/80' },
  { label: 'Special Moments',  sub: 'Book for',  img: '/Images/occasions/special-moments.webp',   overlay: 'from-[#0ea5e9]/80' },
  { label: 'Half Saree',       sub: 'Book for',  img: '/Images/occasions/half-saree.webp',        overlay: 'from-[#dc2626]/80' },
]
const CEL_ROW2 = [
  { label: 'Mom to Be',        sub: 'Book for', img: '/Images/occasions/mom-to-be-v2.webp',       overlay: 'from-[#f9a8d4]/80' },
  { label: 'Baby Shower',      sub: 'Book for', img: '/Images/occasions/baby-shower-v2.webp',     overlay: 'from-[#c084fc]/80' },
  { label: 'Family',           sub: 'Book for', img: '/Images/occasions/family.webp',          overlay: 'from-[#f97316]/80' },
  { label: 'Grand Gathering',  sub: 'Book for', img: '/Images/occasions/grand-gathering.webp', overlay: 'from-[#6366f1]/80' },
  { label: 'Kids Birthday',    sub: 'Celebrate',img: '/Images/occasions/kids-birthday.webp',   overlay: 'from-[#10b981]/80' },
  { label: 'Kids Day Out',     sub: 'Book for', img: '/Images/occasions/kids-day-out.webp',    overlay: 'from-[#f43f5e]/80' },
  { label: 'Family Gathering', sub: 'Book for', img: '/Images/occasions/family-gathering.webp',overlay: 'from-[#8b5cf6]/80' },
  { label: 'Grand Celebration',sub: 'Book for', img: '/Images/occasions/grand-celebration.webp',overlay: 'from-[#0284c7]/80' },
  { label: 'Family Celebration',sub: 'Book for',img: '/Images/occasions/birthday-family.webp', overlay: 'from-[#d97706]/80' },
]

const BOB_MAP_ADDRESS =
  'Bob Talkies, Plot 2 & 3, 4th Floor, SR A2Z Heights, Gokul Plots Junction, near KPHB 9th Phase, Kukatpally, Hyderabad 500085'

export default function HomePage() {
  const occasionOptions = useOccasionOptions()
  const whatsappNumber = useWhatsappNumber()
  const calls = useCallNumbers()
  const contact = useContact()
  const navigate = useNavigate()
  const { dispatch: bookingDispatch } = useBooking()
  const resetBooking = () => bookingDispatch({ type: 'RESET' })
  const { toast } = useToast()
  const location = useLocation()
  const [planHighlight, setPlanHighlight] = useState(false)

  // "Book Now" links here: make the planner pulse (no scrolling)
  useEffect(() => {
    if (!(location.state as { highlightPlan?: boolean } | null)?.highlightPlan) return
    const start = setTimeout(() => setPlanHighlight(true), 150)
    const stop = setTimeout(() => setPlanHighlight(false), 2600)
    return () => { clearTimeout(start); clearTimeout(stop) }
  }, [location.key, location.state])
  const [selectedOccasion, setSelectedOccasion] = useState('')
  const [guests, setGuests] = useState('2')
  const [date, setDate] = useState('')
  usePickerDraft({ occasion: selectedOccasion, guests: Number(guests) || 2, date }, 2)
  /** Book Now was pressed with the occasion or date missing */
  const [planTried, setPlanTried] = useState(false)
  const missing = !selectedOccasion && !date ? 'an occasion and a date' : !selectedOccasion ? 'an occasion' : !date ? 'a date' : ''
  const planError = planTried && missing ? 'Please select an Occasion and Date to continue' : ''
  // highlight only the field(s) still missing, once Book Now has been tried
  const ERR_RING = 'ring-2 ring-[#e5484d] ring-offset-0'
  const occasionErr = planTried && !selectedOccasion ? ERR_RING : ''
  const dateErr = planTried && !date ? ERR_RING : ''
  // homepage title and description from Admin → Settings → Website
  const { data: siteConfig } = useSiteConfig()
  const offersScrollRef = useRef<HTMLDivElement>(null)
  const [offersActiveIndex, setOffersActiveIndex] = useState(0)
  const celRow1Ref = useRef<HTMLDivElement>(null)
  const celRow2Ref = useRef<HTMLDivElement>(null)

  // Section scroll-reveal refs
  const offersRevealRef = useRef(null)
  const offersInView = useInView(offersRevealRef, { once: true, margin: '0px 0px 18% 0px' })
  const celRevealRef = useRef(null)
  const celInView = useInView(celRevealRef, { once: true, margin: '0px 0px 18% 0px' })
  const locationRevealRef = useRef(null)
  const locationInView = useInView(locationRevealRef, { once: true, margin: '0px 0px 18% 0px' })
  const [heroWordIndex, setHeroWordIndex] = useState(0)
  const [heroKey, setHeroKey] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setHeroWordIndex((i) => (i + 1) % HERO_WORDS.length)
      setHeroKey((k) => k + 1)
    }, 2800)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    function makeScroller(ref: React.RefObject<HTMLDivElement | null>, dir: 1 | -1) {
      const el = ref.current
      if (!el) return () => {}
      const node = el
      let frameId: number
      let paused = false
      let initialized = false
      let pos = 0 // keep the position as a float; scrollLeft alone rounds small steps away on scaled displays
      function step() {
        const loop = node.scrollWidth / 3
        if (!initialized && loop > 0) {
          pos = dir === -1 ? loop : 0
          node.scrollLeft = pos
          initialized = true
        }
        if (initialized && !paused) {
          if (Math.abs(node.scrollLeft - pos) > 2) pos = node.scrollLeft // visitor scrolled by hand
          pos += 0.6 * dir
          if (dir === 1 && pos >= loop) pos = 0
          if (dir === -1 && pos <= 0) pos = loop
          node.scrollLeft = pos
        }
        frameId = requestAnimationFrame(step)
      }
      const pause = () => { paused = true }
      const resume = () => { paused = false }
      el.addEventListener('mouseenter', pause)
      el.addEventListener('mouseleave', resume)
      frameId = requestAnimationFrame(step)
      return () => {
        cancelAnimationFrame(frameId)
        el.removeEventListener('mouseenter', pause)
        el.removeEventListener('mouseleave', resume)
      }
    }
    const c1 = makeScroller(celRow1Ref, 1)
    const c2 = makeScroller(celRow2Ref, -1)
    return () => { c1(); c2() }
  }, [])

  const { data: theatres, isLoading: theatresLoading } = useTheatres()
  // the guests picker goes up to the biggest theatre max; more than the max is asked inside the
  // booking (lib/moreGuests.ts)
  const activeMaxes = (theatres ?? []).filter((t) => t.isActive).map((t) => t.capacityMax)
  const maxGuests = activeMaxes.length ? Math.max(...activeMaxes) : 80

  const { data: offers, isLoading: offersLoading } = useOffers()

  useEffect(() => {
    const el = offersScrollRef.current
    if (!el || !offers?.length) return
    const node = el
    const count = offers.length
    let paused = false
    let currentIdx = 0
    const cardW = 336
    const gap = 16
    const stepSize = cardW + gap

    function scrollToIdx(idx: number) {
      currentIdx = idx
      setOffersActiveIndex(idx)
      node.scrollTo({ left: idx * stepSize, behavior: 'smooth' })
    }

    let timerId: ReturnType<typeof setTimeout>
    function scheduleNext() {
      timerId = setTimeout(() => {
        if (!paused) {
          const next = (currentIdx + 1) % count
          scrollToIdx(next)
        }
        scheduleNext()
      }, 2000)
    }

    const pause = () => { paused = true }
    const resume = () => { paused = false }
    node.addEventListener('mouseenter', pause)
    node.addEventListener('mouseleave', resume)
    node.addEventListener('touchstart', pause, { passive: true })
    node.addEventListener('touchend', resume)

    const startId = setTimeout(() => scheduleNext(), 2500)
    return () => {
      clearTimeout(startId)
      clearTimeout(timerId)
      node.removeEventListener('mouseenter', pause)
      node.removeEventListener('mouseleave', resume)
      node.removeEventListener('touchstart', pause)
      node.removeEventListener('touchend', resume)
    }
  }, [offers])

  function handleQuickBook(e: React.MouseEvent<HTMLButtonElement>) {
    if (!selectedOccasion || !date) setPlanTried(true)
    if (!selectedOccasion) {
      toast('warning', 'Select an occasion', 'Please choose what you are celebrating.')
      const mobile = (e.currentTarget.dataset.variant ?? '') === 'mobile'
      setTimeout(() => document.getElementById(`plan-occasion${mobile ? '-m' : ''}`)?.focus(), 100)
      return
    }
    if (!date) {
      toast('warning', 'Select a date', 'Please pick the date of your celebration.')
      setTimeout(() => document.getElementById(`plan-date${(e.currentTarget.dataset.variant ?? '') === 'mobile' ? '-m' : ''}`)?.focus(), 100)
      return
    }
    const params = new URLSearchParams()
    params.set('occasion', selectedOccasion)
    params.set('guests', guests || '2')
    params.set('date', date)
    resetBooking()
    navigate(`/book?${params.toString()}`)
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <>
      <VibeHallIntroPopup />
      <Seo
        title={siteConfig?.seo?.homeTitle || 'BOB Talkies — Premium Private Theatre in Hyderabad'}
        description={siteConfig?.seo?.homeDescription || 'Book a private theatre in Hyderabad for birthdays, anniversaries, proposals and date nights. 4K projection, Dolby Atmos, decoration and photography.'}
        canonical="/"
      />

      <div
        className="home-champagne"
        style={{
          // magenta-plum glow gradient (from the reference swatch), tiled down the page; first 600px eases in from the hero's dark base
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
      <style>{`
        /* shared glassmorphism card look for the home sections (dark wine glass, thin gold edge) */
        .home-champagne .glass-card {
          background: linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(135,0,79,0.30) 45%, rgba(59,0,42,0.42) 100%) !important;
          -webkit-backdrop-filter: blur(14px) saturate(140%); backdrop-filter: blur(14px) saturate(140%);
          border: 1px solid rgba(245,199,106,0.42) !important;
          box-shadow: 0 12px 32px rgba(0,0,0,0.32), 0 0 22px rgba(245,199,106,0.14), inset 0 1px 0 rgba(255,255,255,0.3) !important;
          --tw-ring-shadow: 0 0 #0000 !important;
        }
        .home-champagne .glass-card [class*="text-[#3d0a24]"], .home-champagne .glass-card [class*="text-[#5c1535]"] { color: #fff !important; }
        .home-champagne .glass-card [class*="text-[#5b2535]"], .home-champagne .glass-card [class*="text-[#7d4555]"], .home-champagne .glass-card [class*="text-[#9a6575]"] { color: rgba(255,255,255,0.78) !important; }
        .home-champagne .glass-card [class*="text-[#8f6420]"], .home-champagne .glass-card [class*="text-[#8b1a3a]"] { color: #F5C76A !important; }
        .home-champagne .glass-card [class*="bg-[#fce8f0]"], .home-champagne .glass-card [class*="bg-[#fff3d6]"], .home-champagne .glass-card [class*="bg-[#fff7e8]"] { background: rgba(255,255,255,0.12) !important; border-color: rgba(245,199,106,0.35) !important; }
      `}</style>
      {/* Hero */}
      <section className="relative flex items-center justify-center overflow-hidden" style={{ minHeight: '75vh' }}>
        <HeroBackdropImage />
        <div className="film-grain absolute inset-0 pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 w-full min-w-0 text-center px-4 max-w-[1600px] mx-auto" style={{ paddingTop: '9.3125rem' }}>
          <div className="md:pl-14 md:text-left">
          <Badge variant="gold" className="mb-6 !border-0 !text-sm md:!text-lg !font-medium !text-[#f5d7a1] px-4 py-1.5 md:px-5 md:py-2 font-['Jost',sans-serif]">
            <Sparkles size={12} />
            Hyderabad's #1 Private Celebrations Venue
          </Badge>
          <div className="mb-5 -mt-2">
            <GoogleRatingBadge />
          </div>
          <h1 className="mb-4 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">
            <span className="block text-white">Your Theatre </span>
            <span className="block">
              Your{' '}
              <span key={heroKey} className="relative inline-block whitespace-nowrap">
                <span className="hero-shine-text">{HERO_WORDS[heroWordIndex]}</span>
                <span className="hero-sparkle sp1" aria-hidden="true">✦</span>
                <span className="hero-sparkle sp2" aria-hidden="true">✦</span>
                <span className="hero-sparkle sp3" aria-hidden="true">✦</span>
                <span className="hero-sparkle sp4" aria-hidden="true">✦</span>
              </span>
            </span>
          </h1>
          </div>

          {/* Plan your party — desktop pill (matches design) */}
          <div id="plan" className="relative mx-auto w-full max-w-4xl scroll-mt-28 font-['Jost',sans-serif] mt-28" style={{ marginTop: '7.5rem' }}>
            {/* Left rays */}
            <div className="pointer-events-none absolute left-0 top-1/2 hidden -translate-x-9 -translate-y-1/2 flex-col items-center gap-[9px] md:flex" aria-hidden="true">
              <span className="block h-[2.5px] w-6 rotate-[30deg] rounded-full bg-[#d4a94a]" />
              <span className="block h-[2.5px] w-7 rounded-full bg-[#d4a94a]" />
              <span className="block h-[2.5px] w-6 -rotate-[30deg] rounded-full bg-[#d4a94a]" />
            </div>
            {/* Right rays (mirrored) */}
            <div className="pointer-events-none absolute right-0 top-1/2 hidden translate-x-9 -translate-y-1/2 flex-col items-center gap-[9px] md:flex" aria-hidden="true">
              <span className="block h-[2.5px] w-6 -rotate-[30deg] rounded-full bg-[#d4a94a]" />
              <span className="block h-[2.5px] w-7 rounded-full bg-[#d4a94a]" />
              <span className="block h-[2.5px] w-6 rotate-[30deg] rounded-full bg-[#d4a94a]" />
            </div>

            {/* Gold border shell */}
            <div
              className={`hidden rounded-full p-[1.5px] md:flex
                bg-[linear-gradient(135deg,#e8d48a,#f6e9b8_35%,#c9a84c_65%,#ecd98f)]
                shadow-[0_12px_32px_rgba(201,168,76,0.28),0_2px_8px_rgba(120,80,40,0.10)]
                ${planHighlight ? 'animate-plan-pulse' : ''}`}
            >
              {/* Soft cream inner surface */}
              <div className="flex w-full items-center rounded-full bg-[linear-gradient(180deg,#fffefd_0%,#fcf5ee_100%)] pl-2 pr-[12px] shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),inset_0_-2px_6px_rgba(201,168,76,0.10)]">

                {/* Occasion */}
                <div className="min-w-0 flex-1">
                  <PartySelect
                    id="plan-occasion"
                    value={selectedOccasion}
                    onValueChange={setSelectedOccasion}
                    placeholder="Select Occasion"
                    label="Occasion"
                    icon={<Clapperboard size={28} strokeWidth={1.6} className="text-[#5c1535]" />}
                    options={occasionOptions}
                    className={`h-[80px] rounded-full border-0 bg-transparent pl-16 pr-10 text-[#5c1535] transition-colors hover:bg-white/50 ${occasionErr}`}
                  />
                </div>

                <div className="h-12 w-px shrink-0 bg-[#e6d9c6]" />

                {/* Guests */}
                <div className="min-w-0 flex-1">
                  <PartyCounter
                    id="plan-guests"
                    value={guests}
                    onValueChange={setGuests}
                    min={1}
                    max={maxGuests}
                    label="Guests"
                    icon={<Users size={28} strokeWidth={1.6} className="text-[#5c1535]" />}
                    className="h-[80px] rounded-full border-0 bg-transparent pl-16 pr-4 text-[#5c1535] transition-colors hover:bg-white/50"
                    onAtMax={() => toast('info', `Maximum ${maxGuests} guests`, 'Extra guests can be added inside the booking flow.')}
                  />
                </div>

                <div className="h-12 w-px shrink-0 bg-[#e6d9c6]" />

                {/* Date */}
                <div className="min-w-0 flex-1">
                  <PartyDatePicker
                    id="plan-date"
                    value={date}
                    onChange={setDate}
                    min={today}
                    placeholder="Select Date"
                    label="Date"
                    icon={<CalendarDays size={28} strokeWidth={1.6} className="text-[#5c1535]" />}
                    className={`h-[80px] rounded-full border-0 bg-transparent pl-16 pr-10 text-[#5c1535] transition-colors hover:bg-white/50 ${dateErr}`}
                  />
                </div>

                <div className="h-12 w-px shrink-0 bg-[#e6d9c6]" />

                {/* CTA */}
                <button
                  type="button"
                  onClick={handleQuickBook}

                  className="ml-2 flex h-[56px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full
                    bg-[linear-gradient(135deg,#5c1535_0%,#7b1535_100%)] px-6 text-[15px] font-semibold text-white
                    shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_18px_rgba(59,18,120,0.35)]
                    transition-all hover:brightness-110"
                >
                  Book Now <ArrowRight size={16} />
                </button>
              </div>
            </div>
            {/* Mobile: stacked card */}
            <div className={`md:hidden relative rounded-[2rem] bg-[linear-gradient(135deg,#a81a3a,#f472b6_50%,#f5bd61)] p-[2px] shadow-[0_24px_60px_rgba(107,35,152,0.22)] ${planHighlight ? 'animate-plan-pulse' : ''}`}>
              <div className="rounded-[calc(2rem-2px)] bg-white/95 p-5 text-left backdrop-blur-xl">
                <div className="grid gap-4">
                  <PartySelect
                    id="plan-occasion-m"
                    value={selectedOccasion}
                    onValueChange={setSelectedOccasion}
                    placeholder="Select occasion"
                    icon={<PartyPopper size={18} />}
                    options={occasionOptions}
                    className={occasionErr}
                  />
                  <PartyCounter
                    id="plan-guests-m"
                    value={guests}
                    onValueChange={setGuests}
                    min={1}
                    max={maxGuests}
                    icon={<Users size={18} />}
                    onAtMax={() => toast('info', `Maximum ${maxGuests} guests`, 'Extra guests can be added inside the booking flow.')}
                  />
                  <PartyDatePicker
                    id="plan-date-m"
                    value={date}
                    onChange={setDate}
                    min={today}
                    icon={<CalendarDays size={18} />}
                    className={dateErr}
                  />
                  <button
                    type="button"
                    data-variant="mobile"
                    onClick={handleQuickBook}
                    className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#3d0a24] px-7 text-sm font-semibold text-white shadow-[0_12px_26px_rgba(42,14,79,0.30)] transition-all hover:bg-[#6b1535]"
                  >
                    Book Now <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* FeaturedTheatres — #160438 → #2e0c62 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <FeaturedTheatres />
      </div>

      {/* Add-ons and in-house food */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="rise"><ConcessionBanner /></SectionReveal>
      </div>

      {/* ExperienceCategories — #2e0c62 → #0d0220 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="rise"><ExperienceCategories /></SectionReveal>
      </div>

      {/* ExperiencePicker — #0d0220 → #1a0640 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="rise"><ExperiencePicker /></SectionReveal>
      </div>

      {/* Offers — #1a0640 → #3a0e72 */}
      {(offersLoading || (offers && offers.length > 0)) && (
        <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="curtain">
        <Section bg="base" className="relative overflow-hidden pb-2 md:pb-2">
          {/* unique backdrop: wide warm stage-light glow centred above the cards; masked to zero at the top and bottom so no edge is ever cut */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background: 'radial-gradient(ellipse 48% 42% at 50% 34%, rgba(214,120,150,0.32) 0%, rgba(176,70,120,0.16) 45%, transparent 100%), radial-gradient(ellipse 30% 28% at 50% 30%, rgba(245,199,106,0.20) 0%, transparent 100%)',
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 75%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 75%, transparent 100%)',
            }}
          />
          {/* ── Celebration background ── */}
          {/* Floating balloons */}
          {[
            { left: '5%',  color: '#f472b6', w: 22, h: 28, delay: 0,   dur: 7 },
            { left: '15%', color: '#c9a84c', w: 18, h: 24, delay: 1.5, dur: 8 },
            { left: '30%', color: '#c9183a', w: 20, h: 26, delay: 3,   dur: 6.5 },
            { left: '55%', color: '#fb923c', w: 16, h: 22, delay: 0.8, dur: 7.5 },
            { left: '70%', color: '#f472b6', w: 22, h: 28, delay: 2.2, dur: 7 },
            { left: '82%', color: '#c9a84c', w: 18, h: 24, delay: 4,   dur: 6 },
            { left: '92%', color: '#8b1a3a', w: 20, h: 26, delay: 1,   dur: 8.5 },
          ].map((b, i) => (
            <motion.div
              key={`bal-${i}`}
              className="pointer-events-none absolute flex flex-col items-center"
              style={{ left: b.left, bottom: '-10%' }}
              animate={{ y: [0, -420], opacity: [0, 0.45, 0.45, 0] }}
              transition={{ duration: b.dur, repeat: Infinity, delay: b.delay, ease: 'easeOut', times: [0, 0.1, 0.85, 1] }}
              aria-hidden
            >
              <div style={{ width: b.w, height: b.h, background: b.color, borderRadius: '50% 50% 45% 45%', filter: 'blur(0.5px)' }} />
              <div style={{ width: 1, height: 14, background: b.color, opacity: 0.6, marginTop: 1 }} />
            </motion.div>
          ))}

          {/* Confetti ribbons */}
          {[
            { left: '8%',  top: '10%', color: '#fbbf24', w: 8,  h: 3,  delay: 0,   dur: 4.5, rot: 20  },
            { left: '20%', top: '65%', color: '#c9183a', w: 10, h: 3,  delay: 1.1, dur: 3.8, rot: -35 },
            { left: '38%', top: '20%', color: '#f472b6', w: 7,  h: 3,  delay: 2.3, dur: 5,   rot: 50  },
            { left: '52%', top: '75%', color: '#34d399', w: 9,  h: 3,  delay: 0.6, dur: 4.2, rot: -20 },
            { left: '65%', top: '15%', color: '#fbbf24', w: 8,  h: 3,  delay: 1.8, dur: 3.6, rot: 40  },
            { left: '78%', top: '55%', color: '#f472b6', w: 10, h: 3,  delay: 3,   dur: 4.8, rot: -55 },
            { left: '88%', top: '25%', color: '#8b1a3a', w: 7,  h: 3,  delay: 0.4, dur: 5.2, rot: 15  },
            { left: '44%', top: '45%', color: '#34d399', w: 8,  h: 3,  delay: 2.7, dur: 4,   rot: -30 },
          ].map((c, i) => (
            <motion.div
              key={`conf-${i}`}
              className="pointer-events-none absolute rounded-sm"
              style={{ left: c.left, top: c.top, width: c.w, height: c.h, background: c.color }}
              animate={{ rotate: [c.rot, c.rot + 360], y: [-8, 14, -8], opacity: [0.15, 0.5, 0.15] }}
              transition={{ duration: c.dur, repeat: Infinity, delay: c.delay, ease: 'easeInOut' }}
              aria-hidden
            />
          ))}

          {/* Popper burst sparkles */}
          {[
            { cx: '3%',  cy: '30%', color: '#fbbf24' },
            { cx: '95%', cy: '60%', color: '#f472b6' },
            { cx: '50%', cy: '5%',  color: '#c9183a' },
          ].map((pp, pi) => (
            <motion.div key={`pp-${pi}`} className="pointer-events-none absolute" style={{ left: pp.cx, top: pp.cy }} aria-hidden>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, si) => (
                <motion.div
                  key={si}
                  className="absolute rounded-full"
                  style={{ width: 4, height: 4, background: pp.color, left: 0, top: 0 }}
                  animate={{
                    x: [0, Math.cos(angle * Math.PI / 180) * 28, Math.cos(angle * Math.PI / 180) * 42],
                    y: [0, Math.sin(angle * Math.PI / 180) * 28, Math.sin(angle * Math.PI / 180) * 42],
                    opacity: [0, 0.5, 0],
                    scale: [0, 1, 0],
                  }}
                  transition={{ duration: 2.4, repeat: Infinity, delay: pi * 1.6 + si * 0.05, ease: 'easeOut' }}
                />
              ))}
            </motion.div>
          ))}

          <motion.div
            ref={offersRevealRef}
            className="flex items-start justify-between mb-6"
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            animate={offersInView ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="relative">
                  <Clapperboard size={28} className="text-[#F5C76A]" strokeWidth={1.8} />
                  <Sparkles size={11} className="text-[#d4a94a] absolute -top-1.5 -right-1.5" />
                </div>
                <p className="font-cursive text-2xl md:text-3xl text-[#c9933a]">Limited Time</p>
              </div>
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-black leading-tight">
                <span className="text-white">Current </span>
                <span className="text-[#ff9bb8]">Offers</span>
              </h2>
              <div className="mt-2 h-[3px] w-10 rounded-full bg-[#d4a94a]" />
            </div>
            <Link
              to="/offers"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#f5d7a1]/60 px-4 py-2 text-xs font-semibold text-[#f5d7a1] hover:bg-white/10 transition-colors mt-1"
            >
              View All <ChevronRight size={14} />
            </Link>
          </motion.div>

          <div ref={offersScrollRef} className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 md:-mx-6 md:px-6 [&::-webkit-scrollbar]:hidden scroll-smooth snap-x snap-mandatory">
            {offersLoading
              ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="w-[320px] h-44 shrink-0" rounded="lg" />)
              : offers?.map((offer, i) => (
                  <motion.div
                    key={offer.id}
                    className="w-[82vw] max-w-[320px] sm:w-[320px] sm:max-w-none md:w-[360px] shrink-0 snap-start"
                    initial={{ opacity: 0, y: 48, rotate: i % 2 === 0 ? -2 : 2 }}
                    animate={offersInView ? { opacity: 1, y: 0, rotate: 0 } : {}}
                    transition={{ delay: i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <OfferTicket offer={offer} index={i} />
                  </motion.div>
                ))}
          </div>

          {/* Centered bubble pagination dots */}
          {!offersLoading && offers && offers.length > 1 && (
            <div className="flex justify-center items-center gap-2 mt-5">
              {offers.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to offer ${i + 1}`}
                  onClick={() => {
                    const el = offersScrollRef.current
                    if (el) { el.scrollLeft = i * 336; setOffersActiveIndex(i) }
                  }}
                  className="transition-all duration-300 rounded-full"
                  style={{
                    width: i === offersActiveIndex ? 24 : 8,
                    height: 8,
                    background: i === offersActiveIndex
                      ? 'linear-gradient(90deg,#c9a84c,#eed98a)'
                      : '#d4a94a40',
                    boxShadow: i === offersActiveIndex ? '0 0 8px rgba(201,168,76,0.5)' : 'none',
                  }}
                />
              ))}
            </div>
          )}
        </Section>
        </SectionReveal>
        </div>
      )}

      {/* Our Theatres */}


      {/* Celebrations — #3a0e72 → #110230 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
      {/* unique backdrop: soft gold sunburst rays fanning out behind the heading; the radial mask hits zero before every edge, so nothing is cut */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[560px]"
        style={{
          background: 'repeating-conic-gradient(from 0deg at 50% 40%, rgba(245,199,106,0.13) 0deg 2.5deg, transparent 2.5deg 11deg)',
          maskImage: 'radial-gradient(ellipse 46% 36% at 50% 40%, black 0%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 46% 36% at 50% 40%, black 0%, transparent 100%)',
        }}
      />
      {/* Choose Your Celebration */}
      <SectionReveal style="zoom">
      <Section bg="base" className="pt-16 md:pt-20">
        {/* Section header */}
        <motion.div
          ref={celRevealRef}
          className="flex flex-col items-center text-center mb-10 md:mb-14"
          initial={{ opacity: 0, scale: 0.88, y: 24 }}
          animate={celInView ? { opacity: 1, scale: 1, y: 0 } : {}}
          transition={{ type: 'spring', stiffness: 160, damping: 18 }}
        >
          <div className="flex items-center gap-2 mb-1">
            <motion.div
              className="relative"
              animate={celInView ? { rotate: [0, -15, 15, -10, 10, 0] } : {}}
              transition={{ delay: 0.4, duration: 0.6 }}
            >
              <PartyPopper size={26} className="text-[#8b1a3a]" strokeWidth={1.8} />
              <Sparkles size={10} className="text-[#d4a94a] absolute -top-1.5 -right-1.5" />
            </motion.div>
            <p className="font-cursive text-2xl md:text-3xl text-[#c9933a]">Every Occasion</p>
          </div>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-black leading-tight">
            <span className="text-white">Choose Your </span>
            <span className="text-[#ff9bb8]">Celebration</span>
          </h2>
          <motion.div
            className="mt-2 h-[3px] rounded-full bg-[#d4a94a]"
            initial={{ width: 0 }}
            animate={celInView ? { width: 40 } : {}}
            transition={{ delay: 0.3, duration: 0.5, ease: 'easeOut' }}
          />
        </motion.div>

        {/* Row 1 — scrolls left */}
        <div
          ref={celRow1Ref}
          className="overflow-x-scroll [&::-webkit-scrollbar]:hidden mb-4"
          style={{
            scrollbarWidth: 'none',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
            maskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
          }}
        >
          <div className="flex gap-4 w-max">
            {CEL_ROW1.map((c, i) => (
              <div
                key={`r1-${i}`}
                className="shrink-0 w-[220px] sm:w-[250px]"
              >
                <div
                  className="relative overflow-hidden rounded-2xl"
                  style={{ height: 300 }}
                >
                  <img
                    src={c.img}
                    alt={c.label}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-t ${c.overlay} via-black/20 to-transparent`} />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <p className="text-[9px] font-black uppercase tracking-[0.28em] text-white/60 mb-0.5">{c.sub}</p>
                    <p className="font-display text-lg font-bold text-white leading-tight">{c.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row 2 — scrolls right */}
        <div
          ref={celRow2Ref}
          className="overflow-x-scroll [&::-webkit-scrollbar]:hidden"
          style={{
            scrollbarWidth: 'none',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
            maskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
          }}
        >
          <div className="flex gap-4 w-max">
            {CEL_ROW2.map((c, i) => (
              <div
                key={`r2-${i}`}
                className="shrink-0 w-[220px] sm:w-[250px]"
              >
                <div
                  className="relative overflow-hidden rounded-2xl"
                  style={{ height: 300 }}
                >
                  <img
                    src={c.img}
                    alt={c.label}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-t ${c.overlay} via-black/20 to-transparent`} />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <p className="text-[9px] font-black uppercase tracking-[0.28em] text-white/60 mb-0.5">{c.sub}</p>
                    <p className="font-display text-lg font-bold text-white leading-tight">{c.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </Section>
      </SectionReveal>
      </div>

      {/* ExperienceHighlights — #110230 → #280a56 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="tilt"><ExperienceHighlights /></SectionReveal>
      </div>

      {/* VibeHallSpotlight — #280a56 → #060118 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="rise"><VibeHallSpotlight /></SectionReveal>
      </div>

      {/* CelebrationGallery — #060118 → #180438 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="rise"><CelebrationGallery /></SectionReveal>
      </div>

      {/* PersonaliseSurprise — #180438 → #2e0c62 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="curtain"><PersonaliseSurpriseSection /></SectionReveal>
      </div>

      {/* ReviewsSection — #2e0c62 → #0d0220 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="zoom"><ReviewsSection /></SectionReveal>
      </div>

      {/* TheatreFinder — #0d0220 → #1e0648 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="unfold"><TheatreFinder /></SectionReveal>
      </div>

      {/* BobPerks — #1e0648 → #0a0120 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="rise"><BobPerks /></SectionReveal>
      </div>

      {/* InstagramSection — #0a0120 → #260856 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <SectionReveal style="slide"><InstagramSection /></SectionReveal>
      </div>

      {/* Location — #260856 → #0d0220 */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
      <SectionReveal style="tilt">
      <section ref={locationRevealRef} className="py-16 md:py-24 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-[#c9a84c]/8 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full bg-[#8b1a3a]/8 blur-3xl" />
        </div>
        <div className="max-w-7xl mx-auto px-4 md:px-6 relative">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 28 }}
            animate={locationInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-[#c9a84c] text-xs font-bold uppercase tracking-[0.28em] mb-3">Find Us</p>
            <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-black text-white leading-tight mb-4">Visit BOB Talkies</h2>
            <motion.div className="mx-auto h-[3px] rounded-full bg-gradient-to-r from-[#c9a84c] to-[#eed98a]"
              initial={{ width: 0 }} animate={locationInView ? { width: 64 } : {}} transition={{ delay: 0.3, duration: 0.5 }} />
          </motion.div>

          <motion.div
            className="grid md:grid-cols-2 overflow-hidden rounded-[2rem]"
            style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.1)' }}
            initial={{ opacity: 0, y: 40 }}
            animate={locationInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.15, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Info panel */}
            <div className="flex flex-col justify-between p-6 md:p-10">
              <div>
                <h3 className="font-display text-3xl md:text-4xl font-bold text-white mb-7">BOB Talkies — Kukatpally</h3>
                <div className="space-y-5">
                  {[
                    { icon: <MapPin size={20} className="text-[#c9a84c]" />, label: 'Address', content: <p className="text-white/75 leading-relaxed whitespace-pre-line">{contact.address || 'BOB Talkies, Kukatpally,\nHyderabad, Telangana 500072'}</p> },
                    { icon: <Phone size={20} className="text-[#c9a84c]" />, label: 'Phone & WhatsApp', content: (
                      <div className="space-y-1">
                        {calls.map((call) => (
                          <a key={call.href} href={call.href} className="block text-white/75 hover:text-white transition-colors">
                            {call.display}{call.label && <span className="text-white/45"> · {call.label}</span>}
                          </a>
                        ))}
                      </div>
                    ) },
                    { icon: <CalendarDays size={20} className="text-[#c9a84c]" />, label: 'Operating Hours', content: contact.openingHours ? <p className="text-white/75">{contact.openingHours}</p> : <><p className="text-white/75">10:00 AM – 1:00 AM</p><p className="text-[#c9a84c] text-xs mt-0.5 font-semibold">Open 365 Days</p></> },
                  ].map((item, i) => (
                    <motion.div key={item.label} className="flex items-start gap-4"
                      initial={{ opacity: 0, x: -20 }}
                      animate={locationInView ? { opacity: 1, x: 0 } : {}}
                      transition={{ delay: 0.3 + i * 0.1, duration: 0.45 }}
                    >
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'rgba(255,255,255,0.1)' }}>
                        {item.icon}
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45 mb-0.5">{item.label}</p>
                        {item.content}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 mt-8">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link to="/book">Book a Theatre</Link>
                </Button>
                <Button asChild variant="whatsapp" size="lg" className="w-full sm:w-auto">
                  <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon size={18} /> WhatsApp
                  </a>
                </Button>
              </div>
            </div>

            {/* Map */}
            <div className="relative h-72 md:h-auto" style={{ minHeight: 360 }}>
              <iframe
                title="BOB Talkies Location"
                src={`https://www.google.com/maps?q=${encodeURIComponent(BOB_MAP_ADDRESS)}&z=17&output=embed`}
                className="absolute inset-0 h-full w-full"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </motion.div>
        </div>
      </section>
      </SectionReveal>
      </div>
      </div>
    </>
  )
}
