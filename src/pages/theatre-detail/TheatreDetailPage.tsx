import { useEffect, useState, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Users, Monitor, Volume2, ChevronLeft, ChevronRight, Check, MapPin, Calendar, Clock, ArrowRight, Star, Play, Phone, MessageCircle, Clapperboard } from 'lucide-react'
import { format, addMonths, parseISO, getDay } from 'date-fns'
import { motion, useInView, AnimatePresence } from 'framer-motion'
import { Seo } from '@/components/seo/Seo'
import { PriceTag } from '@/components/ui/PriceTag'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/EmptyState'
import { PageShell } from '@/components/layout/PageShell'
import { formatINR } from '@/lib/utils/currency'
import { advanceSummary } from '@/features/booking/advance'
import { formatTime } from '@/lib/utils/date'
import { BookingInclusions } from '@/features/booking/components/BookingInclusions'
import { clampGuests, guestLimits, guestRangeText, reviewerInitial, theatreFacts, theatreSpec } from '@/features/catalog/theatre'
import { useTheatre, useTheatreReviews, useOccasionOptions, usePackages } from '@/features/catalog/api'
import type { Review } from '@/schemas/review'
import { useCalendar, useSlots } from '@/features/booking/hooks/useAvailability'
import { VibeSlotInfo, slotDurationText } from '@/features/booking/components/VibeSlotInfo'
import { PartySelect } from '@/components/ui/PartySelect'
import { PartyCounter } from '@/components/ui/PartyCounter'
import { packageBookingPath } from '@/features/package-booking/package'

// ─── Per-theatre theme config ─────────────────────────────────────────────────
const THEATRE_THEMES: Record<string, {
  name: string; tagline: string; description: string; emoji: string
  palette: { from: string; to: string; accent: string; text: string; badgeBg: string }
  motifs: string[]
}> = {
  delight: {
    name: 'LOVABLE HEART & Flowers Theme',
    tagline: 'Romance blooms in every corner',
    description: 'Adorned with romantic hearts, lush florals, and warm rose-gold lighting — Delight sets the perfect stage for every love-filled celebration.',
    emoji: '💖',
    palette: { from: '#6b0a30', to: '#2d0010', accent: '#ff5b8d', text: '#ffd6e8', badgeBg: 'rgba(255,91,141,0.15)' },
    motifs: ['🌹', '💐', '❤️', '🕯️'],
  },
  heavens: {
    name: 'Heavenly Cloud Theme',
    tagline: 'Float above the ordinary',
    description: "Soft cloud-white drapes, celestial blue lighting, and an ethereal ambiance — Heavens makes you feel like you're celebrating among the clouds.",
    emoji: '☁️',
    palette: { from: '#0a357a', to: '#04142e', accent: '#74b9ff', text: '#d6eeff', badgeBg: 'rgba(116,185,255,0.15)' },
    motifs: ['☁️', '✨', '🌤️', '🕊️'],
  },
  filmdom: {
    name: 'Luminous Lighting Theme',
    tagline: 'Lights, camera, celebration!',
    description: 'Cinematic spotlights, warm amber glows, and professional-grade screen tech — Filmdom is a true tribute to the timeless magic of movies.',
    emoji: '🎬',
    palette: { from: '#7c4500', to: '#2e1800', accent: '#f5a623', text: '#ffe8c0', badgeBg: 'rgba(245,166,35,0.15)' },
    motifs: ['🎬', '🎞️', '💡', '⭐'],
  },
  cosmos: {
    name: 'Cosmic Night - SKY & Moon Theme',
    tagline: 'A universe of memories awaits',
    description: 'Midnight blues, shimmering stars, and a glowing moon backdrop — Cosmos is where grand celebrations reach for the sky and beyond.',
    emoji: '🌙',
    palette: { from: '#08093a', to: '#02020f', accent: '#a78bfa', text: '#e4deff', badgeBg: 'rgba(167,139,250,0.15)' },
    motifs: ['🌙', '⭐', '🌌', '✨'],
  },
  'vibe-hall': {
    name: "Hyderabad's BIGGEST PRIVATE THEATRE",
    tagline: 'Go big or go home',
    description: 'The largest private theatre in Hyderabad — Vibe Hall delivers epic scale, thunderous sound, and room for everyone who matters to you.',
    emoji: '🏆',
    palette: { from: '#430948', to: '#160020', accent: '#c9a84c', text: '#ffefc0', badgeBg: 'rgba(201,168,76,0.15)' },
    motifs: ['🏆', '👑', '🎉', '🔥'],
  },
}

function ThemeBanner({ slug }: { slug: string }) {
  const theme = THEATRE_THEMES[slug]
  if (!theme) return null
  const { palette } = theme
  return (
    <RevealSection>
      <div className="relative rounded-2xl overflow-hidden" style={{
        background: `linear-gradient(140deg, ${palette.from} 0%, ${palette.to} 100%)`,
        border: `1px solid ${palette.accent}55`,
        boxShadow: `0 0 48px ${palette.accent}22, 0 2px 24px rgba(0,0,0,0.5)`,
      }}>
        {/* Big ghost emoji bg */}
        <div className="pointer-events-none absolute -right-4 -top-4 text-[9rem] leading-none opacity-[0.07] select-none">{theme.emoji}</div>

        {/* Animated shimmer line */}
        <div className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${palette.accent}, transparent)` }} />

        <div className="relative px-6 py-6 md:py-7">
          {/* Badge */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.25em]"
            style={{ background: palette.badgeBg, color: palette.accent, border: `1px solid ${palette.accent}44` }}>
            <span className="text-sm">{theme.emoji}</span>
            Signature Theme
          </div>

          {/* Theme name */}
          <h3 className="font-display text-2xl md:text-3xl font-black leading-tight mb-1.5" style={{ color: palette.text }}>
            {theme.name}
          </h3>

          {/* Tagline */}
          <p className="text-sm font-semibold italic mb-4" style={{ color: palette.accent }}>
            "{theme.tagline}"
          </p>

          {/* Divider */}
          <div className="mb-4 h-px w-16 rounded-full" style={{ background: `linear-gradient(90deg, ${palette.accent}, transparent)` }} />

          {/* Description */}
          <p className="text-sm leading-relaxed mb-5" style={{ color: palette.text + 'bb' }}>
            {theme.description}
          </p>

          {/* Motif chips */}
          <div className="flex flex-wrap gap-2">
            {theme.motifs.map((m, i) => (
              <span key={i} className="rounded-full px-3 py-1 text-base select-none"
                style={{ background: palette.badgeBg, border: `1px solid ${palette.accent}30` }}>
                {m}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom accent bar */}
        <div className="h-[3px]" style={{ background: `linear-gradient(90deg, ${palette.accent}, ${palette.accent}60, transparent)` }} />
      </div>
    </RevealSection>
  )
}

const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }
const stagger = { show: { transition: { staggerChildren: 0.07 } } }

function RevealSection({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  return (
    <motion.div ref={ref} variants={fadeUp} initial="hidden" animate={inView ? 'show' : 'hidden'}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  )
}

function StaggerGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div ref={ref} variants={stagger} initial="hidden" animate={inView ? 'show' : 'hidden'} className={className}>
      {children}
    </motion.div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <h2 className="font-display text-xl font-bold text-white whitespace-nowrap">{children}</h2>
      <div className="flex-1 h-px bg-gradient-to-r from-[#c9a84c]/60 to-transparent" />
    </div>
  )
}

const TIER_STYLES: Record<string, { border: string; badge: string; badgeText: string; accent: string }> = {
  silver:   { border: 'border-white/20',              badge: 'bg-white/15',               badgeText: 'text-white/80',   accent: '#a0a0b8' },
  gold:     { border: 'border-[#c9a84c]/50',          badge: 'bg-[#c9a84c]/20',           badgeText: 'text-[#f5c76a]',  accent: '#c9a84c' },
  diamond:  { border: 'border-[#74b9ff]/40',          badge: 'bg-[#74b9ff]/20',           badgeText: 'text-[#74b9ff]',  accent: '#74b9ff' },
  platinum: { border: 'border-[#e8d5a3]/40',          badge: 'bg-[#e8d5a3]/15',           badgeText: 'text-[#e8d5a3]',  accent: '#e8d5a3' },
  custom:   { border: 'border-[#a78bfa]/40',          badge: 'bg-[#a78bfa]/20',           badgeText: 'text-[#a78bfa]',  accent: '#a78bfa' },
}

function PackagesSection({ theatreId, selectedDate }: { theatreId: string; selectedDate: string }) {
  const [isWeekend, setIsWeekend] = useState(() => {
    const dow = getDay(parseISO(selectedDate))
    return dow === 0 || dow === 6
  })
  const { data: packages = [], isLoading } = usePackages(theatreId)
  const available = packages.filter((p) => p.isAvailable)

  useEffect(() => {
    const dow = getDay(parseISO(selectedDate))
    setIsWeekend(dow === 0 || dow === 6)
  }, [selectedDate])

  if (!isLoading && available.length === 0) return null

  return (
    <RevealSection>
      <SectionTitle>Packages &amp; Pricing</SectionTitle>

      {/* Weekday / Weekend toggle */}
      <div className="mb-5 inline-flex gap-1 rounded-full p-1 border border-white/15" style={{ background: 'rgba(255,255,255,0.08)' }}>
        <button
          onClick={() => setIsWeekend(false)}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${!isWeekend ? 'bg-[#c9a84c] text-[#2a0430]' : 'text-white/50 hover:text-white'}`}
        >
          Weekday
        </button>
        <button
          onClick={() => setIsWeekend(true)}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${isWeekend ? 'bg-[#c9a84c] text-[#2a0430]' : 'text-white/50 hover:text-white'}`}
        >
          Weekend / Holiday
        </button>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2].map((i) => <Skeleton key={i} className="h-56 w-full" />)}
        </div>
      ) : (
        <StaggerGrid className="grid sm:grid-cols-2 gap-4">
          {available.map((pkg) => {
            const style = TIER_STYLES[pkg.tier] ?? TIER_STYLES.silver
            const price = isWeekend ? pkg.weekendPricePaise : pkg.pricePaise
            return (
              <motion.div
                key={pkg.id}
                variants={fadeUp}
                transition={{ duration: 0.4 }}
                whileHover={{ y: -4, boxShadow: `0 12px 32px ${style.accent}22` }}
                className={`flex flex-col rounded-2xl border p-5 ${style.border}`}
                style={{ background: 'rgba(255,255,255,0.07)', backdropFilter: 'blur(12px)' }}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    {pkg.badge && (
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest mb-1.5 ${style.badge} ${style.badgeText}`}>
                        {pkg.badge}
                      </span>
                    )}
                    <h3 className="font-display text-lg font-bold text-white leading-tight">{pkg.name}</h3>
                    {pkg.description && <p className="text-xs text-white/55 mt-0.5 leading-relaxed">{pkg.description}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-2xl font-black" style={{ color: style.accent }}>{formatINR(price)}</p>
                    <p className="text-[10px] text-white/40 font-semibold uppercase tracking-wide">onwards</p>
                  </div>
                </div>

                <ul className="flex-1 space-y-1.5 mb-4">
                  {pkg.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2 text-xs text-white/70">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full" style={{ background: `${style.accent}22`, border: `1px solid ${style.accent}44` }}>
                        <Check size={9} style={{ color: style.accent }} />
                      </span>
                      {inc}
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="flex items-center gap-1.5 text-xs text-white/50">
                    <Users size={12} /> {pkg.includedGuests} guests included
                  </span>
                  <Link
                    to={packageBookingPath(pkg.id, theatreId)}
                    className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all hover:opacity-90"
                    style={{ background: `linear-gradient(135deg, ${style.accent}44, ${style.accent}22)`, color: style.accent, border: `1px solid ${style.accent}50` }}
                  >
                    Book <ArrowRight size={11} />
                  </Link>
                </div>
              </motion.div>
            )
          })}
        </StaggerGrid>
      )}
    </RevealSection>
  )
}

export default function TheatreDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const [activeImg, setActiveImg] = useState(0)
  const [videoReview, setVideoReview] = useState<Review | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'))
  const [currentMonth, setCurrentMonth] = useState(format(new Date(), 'yyyy-MM'))

  const [selectedOccasion, setSelectedOccasion] = useState('')
  /** the guest count the visitor picked, and for which theatre; any other theatre starts at its own minimum */
  const [guestChoice, setGuestChoice] = useState<{ theatreId: string; count: number } | null>(null)
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)

  const canBook = Boolean(selectedOccasion && selectedSlotId)

  const occasionOptions = useOccasionOptions()

  const { data: theatre, isLoading, isError, refetch } = useTheatre(slug)
  const reviews = useTheatreReviews(theatre?.slug)
  const navigate = useNavigate()

  // an old link (the theatre's slug was changed in the admin): move to the current address
  const currentSlug = theatre?.slug
  useEffect(() => {
    if (currentSlug && slug && currentSlug !== slug.toLowerCase()) navigate(`/theatres/${currentSlug}`, { replace: true })
  }, [currentSlug, slug, navigate])

  const { data: slots, isLoading: slotsLoading } = useSlots(theatre?.id ?? null, selectedDate)
  // reset slot selection when date changes
  useEffect(() => { setSelectedSlotId(null) }, [selectedDate])
  const { data: calendar } = useCalendar(theatre?.id ?? null, currentMonth)

  if (isLoading) {
    return (
      <PageShell>
        <Skeleton className="h-[480px] w-full mb-6 rounded-none" />
        <div className="max-w-7xl mx-auto px-4 md:px-6 space-y-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </PageShell>
    )
  }

  if (isError || !theatre) {
    return (
      <PageShell>
        <ErrorState title="Theatre Not Found" description="This theatre doesn't exist or is currently unavailable." retry={refetch} />
      </PageShell>
    )
  }

  const guestRange = guestLimits(theatre)
  const guests = clampGuests(theatre, guestChoice?.theatreId === theatre.id ? guestChoice.count : guestRange.min)

  const calendarDays = calendar ?? []
  const monthStart = parseISO(`${currentMonth}-01`)
  const startDow = getDay(monthStart)
  const today = format(new Date(), 'yyyy-MM-dd')

  return (
    <>
      <Seo
        title={theatre.seoTitle || `${theatre.name} | BOB Talkies - Private Theatre Hyderabad`}
        description={theatre.seoDescription || `Book ${theatre.name} at BOB Talkies. ${theatre.screenSize} screen, ${theatre.soundSystem}. Starting from ${formatINR(theatre.startingPricePaise)}.`}
        canonical={`/theatres/${theatre.slug}`}
        ogImage={theatre.ogImage || theatre.images[0]}
      />

      {/* Sticky bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 hidden md:block backdrop-blur-md border-t border-white/15 shadow-[0_-4px_20px_rgba(0,0,0,0.3)]" style={{ background: 'rgba(67,9,72,0.92)' }}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="font-display text-lg font-bold text-white">{theatre.name}</span>
            <span className="h-4 w-px bg-white/20" />
            <span className="text-sm text-white/60">{guestRangeText(theatre, 'guests')}</span>
          </div>
          <div className="flex items-center gap-5">
            <PriceTag paise={theatre.startingPricePaise} dark />
            {canBook ? (
              <Link to={`/book?theatre=${theatre.id}&date=${selectedDate}&slot=${selectedSlotId}${selectedOccasion ? `&occasion=${selectedOccasion}` : ''}&guests=${guests}`} className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] text-white text-sm font-bold px-6 py-2.5 hover:opacity-90 transition-opacity shadow-[0_4px_16px_rgba(50,16,95,0.4)]">
                Book Now <ArrowRight size={14} />
              </Link>
            ) : (
              <button disabled className="inline-flex items-center gap-2 rounded-full bg-white/10 text-white/30 text-sm font-bold px-6 py-2.5 cursor-not-allowed border border-white/10">
                Book Now <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        style={{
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
      <PageShell fullWidth className="pb-24 bg-transparent">

        {/* ── Hero ── */}
        <div className="relative">
          <div className="relative h-[55vh] md:h-[68vh] overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.img
                key={activeImg}
                src={theatre.images[activeImg]}
                alt={`${theatre.name} interior view ${activeImg + 1}`}
                className="absolute inset-0 w-full h-full object-cover"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: 'easeInOut' }}
              />
            </AnimatePresence>
            {/* Gradients */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent" />

            {/* Back link */}
            <Link to="/theatres" className="absolute top-6 left-6 flex items-center gap-1.5 text-white/80 hover:text-white text-sm font-medium transition-colors bg-black/20 backdrop-blur-sm rounded-full px-3 py-1.5">
              <ChevronLeft size={15} /> All Theatres
            </Link>

            {/* Image nav arrows */}
            {theatre.images.length > 1 && (
              <>
                <button onClick={() => setActiveImg((p) => (p - 1 + theatre.images.length) % theatre.images.length)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:bg-black/50 transition-all"
                  aria-label="Previous image"><ChevronLeft size={16} /></button>
                <button onClick={() => setActiveImg((p) => (p + 1) % theatre.images.length)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:bg-black/50 transition-all"
                  aria-label="Next image"><ChevronRight size={16} /></button>
              </>
            )}

            {/* Dot nav */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5">
              {theatre.images.map((_, i) => (
                <button key={i} onClick={() => setActiveImg(i)}
                  className={`rounded-full transition-all duration-300 ${i === activeImg ? 'bg-[#c9a84c] w-5 h-1.5' : 'bg-white/40 w-1.5 h-1.5'}`}
                  aria-label={`Image ${i + 1}`} />
              ))}
            </div>

            {/* Title */}
            <motion.div
              initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
              className="absolute bottom-10 left-6 md:left-12 md:bottom-14"
            >
              <motion.p initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.5 }}
                className="text-[#d4a94a] text-xs uppercase tracking-[0.3em] font-semibold mb-1.5">{theatre.tagline}</motion.p>
              <h1 className="font-display text-4xl md:text-6xl font-bold text-white leading-tight drop-shadow-xl">{theatre.name}</h1>
              <motion.div initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.5, ease: 'easeOut' }} style={{ transformOrigin: 'left' }}
                className="mt-3 flex items-center gap-3">
                <div className="h-[2px] w-10 bg-gradient-to-r from-[#c9a84c] to-[#eed98a] rounded-full" />
                <span className="text-white/60 text-sm">{guestRangeText(theatre, 'guests')}</span>
                {THEATRE_THEMES[slug ?? ''] && (
                  <>
                    <span className="h-3 w-px bg-white/20" />
                    <span className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest"
                      style={{
                        background: THEATRE_THEMES[slug ?? ''].palette.badgeBg,
                        color: THEATRE_THEMES[slug ?? ''].palette.accent,
                        border: `1px solid ${THEATRE_THEMES[slug ?? ''].palette.accent}50`,
                      }}>
                      <span>{THEATRE_THEMES[slug ?? ''].emoji}</span>
                      {THEATRE_THEMES[slug ?? ''].name}
                    </span>
                  </>
                )}
              </motion.div>
            </motion.div>
          </div>

          {/* Thumbnail strip */}
          <div className="border-b border-white/10 px-4 md:px-12 py-2.5 flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden" style={{ background: 'rgba(26,5,48,0.75)', backdropFilter: 'blur(10px)', scrollbarWidth: 'none' }}>
            {theatre.images.map((img, i) => (
              <button key={i} onClick={() => setActiveImg(i)}
                className={`shrink-0 w-16 h-11 rounded-lg overflow-hidden border-2 transition-all ${i === activeImg ? 'border-[#c9a84c] shadow-[0_0_8px_rgba(201,168,76,0.35)]' : 'border-transparent opacity-60 hover:opacity-100 hover:border-[#e8d5a3]'}`}>
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* ── Quick stats bar ── */}
        <div className="border-b border-white/10" style={{ background: 'rgba(26,5,48,0.6)', backdropFilter: 'blur(8px)' }}>
          <motion.div
            className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex flex-wrap gap-6 md:gap-10"
            initial="hidden" animate="show"
            variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }}
          >
            {[
              { icon: <Users size={15} />, label: guestRangeText(theatre) },
              { icon: <Monitor size={15} />, label: theatre.screenSize },
              { icon: <Monitor size={15} />, label: theatre.resolution },
              { icon: <Volume2 size={15} />, label: theatre.soundSystem },
              { icon: <MapPin size={15} />, label: 'Kukatpally, Hyderabad' },
            ].map((s) => (
              <motion.div key={s.label} variants={fadeUp} transition={{ duration: 0.4 }}
                className="flex items-center gap-2 text-sm">
                <span className="text-[#c9a84c]">{s.icon}</span>
                <span className="text-white/85 font-medium">{s.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* ── Main grid ── */}
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-14">
          <div className="grid lg:grid-cols-[1fr_340px] gap-10 xl:gap-14">

            {/* ── Left column ── */}
            <div className="space-y-12">

              {/* Theme banner */}
              <ThemeBanner slug={slug ?? ''} />

              {/* About */}
              <RevealSection>
                <SectionTitle>About this Theatre</SectionTitle>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Guests</p>
                    <p className="mt-1 text-base font-bold text-white">{theatre.capacityMin} – {theatre.capacityMax}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Included in price</p>
                    <p className="mt-1 text-base font-bold text-white">{theatre.capacityMin} {theatre.capacityMin === 1 ? 'guest' : 'guests'}</p>
                  </div>
                  {theatre.extraGuestPricePaise > 0 && (
                    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Extra guest</p>
                      <p className="mt-1 text-base font-bold text-white">{formatINR(theatre.extraGuestPricePaise)} / person</p>
                    </div>
                  )}
                  {theatre.screenSize && (
                    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Screen</p>
                      <p className="mt-1 text-base font-bold text-white">{theatre.screenSize}{theatre.resolution ? ` ${theatre.resolution}` : ''}</p>
                    </div>
                  )}
                  {theatre.soundSystem && (
                    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Sound</p>
                      <p className="mt-1 text-base font-bold text-white">{theatre.soundSystem}</p>
                    </div>
                  )}
                  {theatre.durationNote && (
                    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Duration</p>
                      <p className="mt-1 text-base font-bold text-white">{theatre.durationNote}</p>
                    </div>
                  )}
                </div>
              </RevealSection>

              {/* Facilities */}
              <RevealSection>
                <SectionTitle>Facilities Included</SectionTitle>
                <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {theatreFacts(theatre).map((f) => (
                    <motion.li key={f} variants={fadeUp} transition={{ duration: 0.35 }}
                      whileHover={{ y: -3, boxShadow: '0 6px 20px rgba(201,168,76,0.15)' }}
                      className="flex items-center gap-2.5 rounded-xl px-4 py-3 border border-white/15 text-sm text-white/90 font-medium list-none cursor-default" style={{ background: 'rgba(255,255,255,0.08)' }}>
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#c9a84c]/15 border border-[#c9a84c]/30">
                        <Check size={11} className="text-[#c9a84c]" />
                      </span>
                      {f}
                    </motion.li>
                  ))}
                </StaggerGrid>
              </RevealSection>

              {/* Catering note for Cosmos & Vibe Hall */}
              {(theatre.slug === 'cosmos' || theatre.slug === 'vibe-hall') && (
                <RevealSection>
                  <div className="flex items-start gap-3 rounded-2xl border border-[#c9a84c]/40 px-4 py-3.5" style={{ background: 'rgba(201,168,76,0.08)' }}>
                    <span className="mt-0.5 text-lg leading-none">🍽</span>
                    <div>
                      <p className="font-bold text-[#c9a84c] text-sm uppercase tracking-wide">Catering Available</p>
                      <p className="mt-1 text-sm text-white/70 leading-relaxed">
                        Minimum 20 plates. Contact our customer support at{' '}
                        <a href="tel:9888994989" className="font-semibold text-[#c9a84c] hover:underline">98889 94989</a>{' '}
                        for menu options and pricing details.
                      </p>
                    </div>
                  </div>
                </RevealSection>
              )}

              {/* What's included in my booking */}
              <RevealSection>
                <SectionTitle>What's Included in My Booking</SectionTitle>
                <BookingInclusions theatre={theatre} dark />
              </RevealSection>

              {/* Packages & Pricing — dynamic from admin */}
              <PackagesSection theatreId={theatre.id} selectedDate={selectedDate} />

              {/* Suitable for */}
              <RevealSection>
                <SectionTitle>Perfect For</SectionTitle>
                <StaggerGrid className="flex flex-wrap gap-2">
                  {theatre.suitableFor.map((s) => (
                    <motion.span key={s} variants={fadeUp} transition={{ duration: 0.3 }}
                      whileHover={{ scale: 1.06 }}
                      className="capitalize text-sm font-semibold text-[#f5c76a] border border-[#c9a84c]/40 bg-[#c9a84c]/15 rounded-full px-4 py-1.5 hover:bg-[#c9a84c]/25 transition-colors cursor-default">
                      {s.replace(/-/g, ' ')}
                    </motion.span>
                  ))}
                </StaggerGrid>
              </RevealSection>

              {/* Find Us */}
              {(theatre.address || theatre.phone || theatre.operatingHours) && (
                <RevealSection>
                  <SectionTitle>Find Us</SectionTitle>
                  <div className="grid sm:grid-cols-3 gap-4">
                    {(theatre.address) && (
                      <div className="flex items-start gap-3 rounded-2xl border border-white/15 px-4 py-4" style={{ background: 'rgba(255,255,255,0.07)' }}>
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9a84c]/15 border border-[#c9a84c]/30">
                          <MapPin size={15} className="text-[#c9a84c]" />
                        </span>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-[#c9a84c] mb-1">Address</p>
                          <p className="text-sm text-white/80 leading-relaxed whitespace-pre-line">{theatre.address}</p>
                        </div>
                      </div>
                    )}
                    {(theatre.phone || theatre.whatsapp) && (
                      <div className="flex items-start gap-3 rounded-2xl border border-white/15 px-4 py-4" style={{ background: 'rgba(255,255,255,0.07)' }}>
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9a84c]/15 border border-[#c9a84c]/30">
                          <Phone size={15} className="text-[#c9a84c]" />
                        </span>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-[#c9a84c] mb-1">Phone &amp; WhatsApp</p>
                          {theatre.phone && (
                            <a href={`tel:${theatre.phone.replace(/\s/g, '')}`} className="block text-sm font-semibold text-white/90 hover:text-[#c9a84c] transition-colors">
                              {theatre.phone}
                            </a>
                          )}
                          {theatre.whatsapp && theatre.whatsapp !== theatre.phone && (
                            <a href={`https://wa.me/${theatre.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1.5 text-sm text-white/70 hover:text-[#c9a84c] transition-colors">
                              <MessageCircle size={12} /> {theatre.whatsapp}
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                    {(theatre.operatingHours || theatre.operatingDays) && (
                      <div className="flex items-start gap-3 rounded-2xl border border-white/15 px-4 py-4" style={{ background: 'rgba(255,255,255,0.07)' }}>
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9a84c]/15 border border-[#c9a84c]/30">
                          <Clock size={15} className="text-[#c9a84c]" />
                        </span>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-[#c9a84c] mb-1">Operating Hours</p>
                          {theatre.operatingHours && <p className="text-sm font-semibold text-white/90">{theatre.operatingHours}</p>}
                          {theatre.operatingDays && <p className="text-sm text-white/60 mt-0.5">{theatre.operatingDays}</p>}
                        </div>
                      </div>
                    )}
                  </div>
                </RevealSection>
              )}

              {/* Reviews */}
              {(() => {
                if (!reviews.length || !theatre) return null
                const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
                return (
                  <RevealSection>
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="font-display text-xl font-bold text-white whitespace-nowrap">Guest Reviews</h2>
                      <div className="flex-1 h-px bg-gradient-to-r from-[#c9a84c]/60 to-transparent" />
                    </div>
                    <div className="flex items-center gap-2 mb-6">
                      {[1,2,3,4,5].map(s => <Star key={s} size={12} fill={s <= Math.round(average) ? '#c9a84c' : 'rgba(255,255,255,0.2)'} stroke="none" />)}
                      <span className="text-sm font-black text-white">{average.toFixed(1)}</span>
                      <span className="text-xs text-white/40 ml-1">· {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span>
                    </div>
                    <StaggerGrid className="grid sm:grid-cols-2 gap-5">
                      {reviews.map((r) => (
                        <motion.div key={r.id} variants={fadeUp} transition={{ duration: 0.4 }}
                          whileHover={{ y: -4, boxShadow: '0 12px 36px rgba(201,168,76,0.14)' }}
                          className="group rounded-2xl border border-white/10 hover:border-[#c9a84c]/60 transition-all overflow-hidden" style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.09) 0%, rgba(135,0,79,0.20) 50%, rgba(59,0,42,0.32) 100%)', backdropFilter: 'blur(14px)' }}>
                          {/* Thumb */}
                          <div
                            className="relative h-36 overflow-hidden cursor-pointer"
                            onClick={() => r.video && setVideoReview(r)}
                          >
                            <img src={r.photo || theatre.images[0]} alt={r.occasion || r.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                            {r.occasion && <span className="absolute top-3 left-3 text-[9px] font-black uppercase tracking-wider rounded-full px-2.5 py-1 text-white bg-[#c9a84c]">{r.occasion}</span>}
                            {r.video && (
                              <>
                                <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/50 backdrop-blur-sm px-2.5 py-1">
                                  <Play size={9} className="text-white" fill="white" />
                                  <span className="text-[9px] font-bold text-white">Watch Reel</span>
                                </div>
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/80 bg-white/20 backdrop-blur-sm">
                                    <Play size={13} className="text-white ml-0.5" fill="white" />
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                          {/* Body */}
                          <div className="p-4">
                            <div className="flex items-center gap-3 mb-3">
                              <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#c9a84c]/20 text-sm font-black text-white ring-2 ring-[#c9a84c]/30">{reviewerInitial(r.name)}</span>
                              <div>
                                <p className="font-black text-white text-sm">{r.name}</p>
                                <div className="flex gap-0.5 mt-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>{[1,2,3,4,5].map(s => <Star key={s} size={9} fill={s <= r.rating ? '#f59e0b' : 'rgba(255,255,255,0.2)'} stroke="none" />)}</div>
                              </div>
                            </div>
                            <p className="text-white/75 text-sm leading-relaxed">
                              <span className="text-lg font-serif leading-none mr-0.5 text-[#c9a84c]">"</span>
                              {r.text}
                              <span className="text-lg font-serif leading-none ml-0.5 text-[#c9a84c]">"</span>
                            </p>
                          </div>
                          <div className="h-[3px] bg-gradient-to-r from-[#c9a84c] to-[#c9a84c]/30" />
                        </motion.div>
                      ))}
                    </StaggerGrid>
                  </RevealSection>
                )
              })()}

              {/* Video overlay */}
              <AnimatePresence>
                {videoReview && (
                  <motion.div
                    className="fixed inset-0 z-[200] flex items-center justify-center p-4"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    onClick={() => setVideoReview(null)}
                  >
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
                    <motion.div
                      className="relative z-10 w-full max-w-2xl rounded-3xl overflow-hidden"
                      initial={{ scale: 0.88, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.88, y: 40 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                      onClick={e => e.stopPropagation()}
                      style={{ boxShadow: '0 32px 80px rgba(0,0,0,0.5), 0 0 0 2px #c9a84c' }}
                    >
                      <div className="relative bg-[#0d0618]" style={{ aspectRatio: '16/9' }}>
                        <video src={videoReview.video} controls autoPlay playsInline className="relative z-10 w-full h-full object-contain" />
                        <div className="absolute top-0 inset-x-0 h-1 bg-[#c9a84c]" />
                      </div>
                    </motion.div>
                    <button
                      className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm text-white hover:bg-white/30 transition-colors"
                      onClick={() => setVideoReview(null)}
                    >✕</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ── Sidebar ── */}
            <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}>
              <div className="rounded-2xl border border-white/15 overflow-hidden" style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.11) 0%, rgba(135,0,79,0.26) 50%, rgba(59,0,42,0.40) 100%)', backdropFilter: 'blur(16px)', boxShadow: '0 12px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.18)' }}>
                {/* Header */}
                <div className="bg-[#5c1535] px-5 py-4">
                  <h3 className="font-display text-lg font-bold text-white">Check Availability</h3>
                  <p className="text-white/60 text-xs mt-0.5">Pick a date to see open slots</p>
                </div>

                <div className="p-5 space-y-5">

                  {/* Occasion */}
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/80 mb-1.5">Occasion</p>
                    <PartySelect
                      id="detail-occasion"
                      value={selectedOccasion}
                      onValueChange={setSelectedOccasion}
                      placeholder="Select occasion"
                      options={occasionOptions}
                      icon={<Clapperboard size={16} className="text-[#c9a84c]" />}
                      className="rounded-xl h-11 text-sm"
                      dark
                    />
                  </div>

                  {/* Guests */}
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/80 mb-1.5">Guests</p>
                    <PartyCounter
                      id="detail-guests"
                      value={String(guests)}
                      onValueChange={(v) => setGuestChoice({ theatreId: theatre.id, count: Number(v) })}
                      min={guestRange.min}
                      max={guestRange.max}
                      icon={<Users size={16} className="text-[#c9a84c]" />}
                      className="rounded-xl h-11 text-sm"
                      dark
                    />
                  </div>
                  

                  {/* Mini calendar */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <button onClick={() => setCurrentMonth(format(addMonths(parseISO(`${currentMonth}-01`), -1), 'yyyy-MM'))}
                        className="p-1.5 rounded-lg text-white/50 hover:text-[#c9a84c] hover:bg-[#c9a84c]/10 transition-colors"
                        aria-label="Previous month"><ChevronLeft size={16} /></button>
                      <span className="text-sm font-bold text-white">{format(parseISO(`${currentMonth}-01`), 'MMMM yyyy')}</span>
                      <button onClick={() => setCurrentMonth(format(addMonths(parseISO(`${currentMonth}-01`), 1), 'yyyy-MM'))}
                        className="p-1.5 rounded-lg text-white/50 hover:text-[#c9a84c] hover:bg-[#c9a84c]/10 transition-colors"
                        aria-label="Next month"><ChevronRight size={16} /></button>
                    </div>
                    <div className="grid grid-cols-7 text-center mb-1">
                      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                        <span key={i} className="text-[9px] text-white/35 py-1 font-bold uppercase tracking-widest">{d}</span>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-y-0.5">
                      {Array.from({ length: startDow }, (_, i) => <div key={`e-${i}`} />)}
                      {calendarDays.map((day) => {
                        const isSelected = day.date === selectedDate
                        const isPast = day.date < today
                        const isUnavail = day.status === 'unavailable' || day.status === 'fully_booked' || isPast
                        return (
                          <button
                            key={day.date}
                            disabled={isUnavail}
                            onClick={() => !isUnavail && setSelectedDate(day.date)}
                            className={`text-xs py-1.5 rounded-lg transition-all font-semibold ${
                              isSelected
                                ? 'bg-[#c9a84c] text-white shadow-[0_2px_8px_rgba(201,168,76,0.4)]'
                                : isUnavail
                                ? 'text-white/20 cursor-not-allowed'
                                : day.status === 'high_demand'
                                ? 'text-orange-400 hover:bg-orange-500/15'
                                : day.status === 'offer_date'
                                ? 'text-[#c9a84c] hover:bg-[#c9a84c]/15'
                                : 'text-white/70 hover:bg-[#c9a84c]/15 hover:text-white'
                            }`}
                          >
                            {parseInt(day.date.split('-')[2])}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Slots */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Calendar size={13} className="text-[#c9a84c]" />
                      <span className="text-sm font-bold text-white">{format(parseISO(selectedDate), 'dd MMM yyyy')}</span>
                    </div>
                    {slotsLoading ? (
                      <div className="space-y-2">
                        {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-11 w-full" />)}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {slots?.map((slot) => {
                          const unavailable = slot.status === 'booked' || slot.status === 'held'
                          const isSelected = selectedSlotId === slot.id
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              disabled={unavailable}
                              onClick={() => !unavailable && setSelectedSlotId(isSelected ? null : slot.id)}
                              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm transition-all text-left ${
                                unavailable
                                  ? 'border-white/8 text-white/25 cursor-not-allowed bg-white/4'
                                  : isSelected
                                  ? 'border-[#c9a84c] bg-[#c9a84c]/20 text-white shadow-[0_0_12px_rgba(201,168,76,0.25)]'
                                  : slot.status === 'high_demand'
                                  ? 'border-orange-400/40 bg-orange-500/10 text-white hover:bg-orange-500/20'
                                  : 'border-white/15 hover:border-[#c9a84c]/60 hover:bg-[#c9a84c]/10 text-white/90'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <Clock size={12} className={isSelected ? 'text-[#c9a84c]' : 'text-[#c9a84c]/70'} />
                                <span>
                                  {formatTime(slot.start)} – {formatTime(slot.end)}
                                  {theatre.slug === 'vibe-hall' && <span className="block text-[11px] opacity-70">{slotDurationText(slot)}</span>}
                                </span>
                                {slot.status === 'high_demand' && (
                                  <span className="text-[9px] font-black uppercase text-orange-500 border border-orange-200 bg-orange-50 rounded-full px-1.5 py-0.5 tracking-wide">Hot</span>
                                )}
                              </span>
                              <span className="text-right text-sm">
                                {slot.originalPricePaise != null && slot.originalPricePaise > slot.pricePaise && (
                                  <>
                                    <span className="block text-[9px] font-black uppercase tracking-wide text-[#f5a0bc]">{slot.offerLabel}</span>
                                    <s className="mr-1 text-xs text-white/35">{formatINR(slot.originalPricePaise)}</s>
                                  </>
                                )}
                                <span className="font-bold text-[#f5c76a]">{formatINR(slot.pricePaise)}</span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                    {theatre.slug === 'vibe-hall' && <VibeSlotInfo dark className="mt-3" />}
                  </div>

                  {/* Book CTA */}
                  <div className="pt-4 border-t border-white/10">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs text-white/45">Starting from</span>
                      <PriceTag paise={theatre.startingPricePaise} prefix="" dark />
                    </div>
                    {canBook ? (
                      <Link
                        to={`/book?theatre=${theatre.id}&date=${selectedDate}&slot=${selectedSlotId}${selectedOccasion ? `&occasion=${selectedOccasion}` : ''}&guests=${guests}`}
                        className="flex items-center justify-center gap-2 w-full rounded-xl bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] text-white text-sm font-bold py-3 hover:opacity-90 transition-opacity shadow-[0_4px_20px_rgba(50,16,95,0.5)]"
                      >
                        Book Now <ArrowRight size={14} />
                      </Link>
                    ) : (
                      <div className="space-y-1.5">
                        <button
                          disabled
                          className="flex items-center justify-center gap-2 w-full rounded-xl bg-white/10 text-white/30 text-sm font-bold py-3 cursor-not-allowed border border-white/10"
                        >
                          Book Now <ArrowRight size={14} />
                        </button>
                        <p className="text-center text-[10px] text-white/40">
                          {!selectedOccasion && !selectedSlotId
                            ? 'Select an occasion & time slot to continue'
                            : !selectedOccasion
                            ? 'Select an occasion to continue'
                            : 'Select a time slot to continue'}
                        </p>
                      </div>
                    )}
                    {theatre.advance && (
                      <p className="text-center text-[10px] text-white/50 mt-2">Advance to confirm: {advanceSummary(theatre.advance)} · rest at the venue</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

          </div>
        </div>
      </PageShell>
      </div>
    </>
  )
}
