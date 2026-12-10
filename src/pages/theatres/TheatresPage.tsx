import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { guestRangeText, reviewerInitial, theatreFacts } from '@/features/catalog/theatre'
import { CONFIRM_TEXT } from '@/content/bookingInclusions'
import { ChevronLeft, ChevronRight, X, Pause, Play, Images, Star } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Seo } from '@/components/seo/Seo'
import { PriceTag } from '@/components/ui/PriceTag'
import { ErrorState } from '@/components/ui/EmptyState'
import { PageShell } from '@/components/layout/PageShell'
import type { Theatre } from '@/schemas/theatre'
import type { Review } from '@/schemas/review'
import { useTheatreReviews, useTheatres } from '@/features/catalog/api'

const AUTOPLAY_MS = 7000
const CONDENSED = "'Bebas Neue', 'Oswald', 'Anton', 'Arial Narrow', sans-serif"


/** Per-theatre visual identity — accent colour, badge label, short product description */
const IDENTITY: Record<string, {
  accent: string
  glow: string
  tint: string        // subtle image overlay tint (rgba)
  label: string       // identity badge
  desc: string        // short product description shown on the slide
}> = {
  delight: {
    accent: '#f43f5e',
    glow:   'rgba(244,63,94,0.40)',
    tint:   'rgba(136,19,55,0.18)',
    label:  'INTIMATE',
    desc:   'Intimate luxury for couples and small celebrations.',
  },
  heavens: {
    accent: '#a78bfa',
    glow:   'rgba(167,139,250,0.40)',
    tint:   'rgba(76,29,149,0.18)',
    label:  'STYLISH',
    desc:   'Comfortable and stylish group experiences.',
  },
  filmdom: {
    accent: '#fbbf24',
    glow:   'rgba(251,191,36,0.40)',
    tint:   'rgba(120,53,15,0.18)',
    label:  'CINEMATIC',
    desc:   'Premium group celebrations and movie experiences.',
  },
  cosmos: {
    accent: '#818cf8',
    glow:   'rgba(129,140,248,0.40)',
    tint:   'rgba(30,27,75,0.22)',
    label:  'GRAND',
    desc:   'A distinctive immersive group experience.',
  },
  'vibe-hall': {
    accent: '#34d399',
    glow:   'rgba(52,211,153,0.40)',
    tint:   'rgba(6,78,59,0.20)',
    label:  'PARTY HALL',
    desc:   'Large celebrations, sports screenings, seminars and private events.',
  },
}

const pad = (n: number) => String(n).padStart(2, '0')

const FALLBACK = IDENTITY['delight']

function getIdentity(theatre?: Theatre) {
  if (!theatre) return FALLBACK
  return IDENTITY[theatre.slug] ?? FALLBACK
}

// ─── Per-theatre reviews ──────────────────────────────────────────────────────

function TheatreReviewsSection({ theatreSlug, accent, fallbackImage }: { theatreSlug: string; accent: string; fallbackImage: string }) {
  const reviews = useTheatreReviews(theatreSlug)
  const [videoReview, setVideoReview] = useState<Review | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  if (!reviews.length) return null
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length

  return (
    <>
      <section ref={ref} className="relative py-16 md:py-20 overflow-hidden" style={{ background: 'transparent' }}>
        <style>{`
          @keyframes tr-rise { from { opacity:0; transform:translateY(28px) } to { opacity:1; transform:translateY(0) } }
        `}</style>

        {/* subtle blobs */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-20 left-1/4 h-72 w-72 rounded-full blur-3xl" style={{ background: accent + '12' }} />
          <div className="absolute bottom-0 right-10 h-56 w-56 rounded-full blur-3xl" style={{ background: accent + '0e' }} />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 md:px-8">
          {/* header */}
          <AnimatePresence mode="wait">
            <motion.div
              key={theatreSlug}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45 }}
              className="mb-10"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="h-px flex-1 max-w-[40px]" style={{ background: accent }} />
                <span className="text-xs font-black uppercase tracking-widest" style={{ color: accent }}>Guest Reviews</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-white">
                What Guests Loved About{' '}
                <span style={{ background: `linear-gradient(135deg,${accent},${accent}99)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  This Theatre
                </span>
              </h2>
              <div className="flex items-center gap-2 mt-2">
                {[1,2,3,4,5].map(s => <Star key={s} size={14} fill={s <= Math.round(average) ? accent : 'rgba(255,255,255,0.2)'} stroke="none" />)}
                <span className="text-sm font-black text-white">{average.toFixed(1)}</span>
                <span className="text-xs text-white/60 ml-1">· {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* reviews grid */}
          <AnimatePresence mode="wait">
            <motion.div
              key={theatreSlug + '-grid'}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-5"
            >
              {reviews.map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -5 }}
                  className="group relative flex flex-col rounded-3xl overflow-hidden border border-white/10"
                  style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(135,0,79,0.22) 50%, rgba(59,0,42,0.35) 100%)', backdropFilter: 'blur(14px)', boxShadow: '0 12px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.15)' }}
                >
                  {/* thumb */}
                  <div
                    className="relative h-40 overflow-hidden cursor-pointer"
                    onClick={() => r.video && setVideoReview(r)}
                  >
                    <img src={r.photo || fallbackImage} alt={r.occasion || r.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                    {/* occasion badge */}
                    {r.occasion && (
                      <span
                        className="absolute top-3 left-3 text-[9px] font-black uppercase tracking-wider rounded-full px-2.5 py-1 text-white"
                        style={{ background: accent }}
                      >{r.occasion}</span>
                    )}

                    {/* video chip */}
                    {r.video && (
                      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/50 backdrop-blur-sm px-2.5 py-1">
                        <Play size={9} className="text-white" fill="white" />
                        <span className="text-[9px] font-bold text-white">Watch Reel</span>
                      </div>
                    )}

                    {/* hover play */}
                    {r.video && (
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/80 bg-white/20 backdrop-blur-sm">
                          <Play size={14} className="text-white ml-0.5" fill="white" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* body */}
                  <div className="flex flex-col flex-1 p-5 gap-3">
                    <div className="flex items-center gap-3">
                      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black text-white ring-2" style={{ background: accent + '33', '--tw-ring-color': accent + '55' } as React.CSSProperties}>{reviewerInitial(r.name)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-black text-white text-sm truncate">{r.name}</p>
                        <div className="flex gap-0.5 mt-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
                          {[1,2,3,4,5].map(s => <Star key={s} size={9} fill={s <= r.rating ? '#f59e0b' : 'rgba(255,255,255,0.2)'} stroke="none" />)}
                        </div>
                      </div>
                    </div>
                    <p className="text-white/80 text-sm leading-relaxed flex-1">
                      <span className="text-xl font-serif leading-none mr-0.5" style={{ color: accent }}>"</span>
                      {r.text}
                      <span className="text-xl font-serif leading-none ml-0.5" style={{ color: accent }}>"</span>
                    </p>
                  </div>

                  {/* accent stripe */}
                  <div className="h-[3px]" style={{ background: `linear-gradient(90deg,${accent},${accent}44)` }} />
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* video overlay */}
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
              style={{ boxShadow: `0 32px 80px rgba(0,0,0,0.5), 0 0 0 2px ${accent}` }}
            >
              <div className="relative bg-[#0d0618]" style={{ aspectRatio: '16/9' }}>
                <video src={videoReview.video} controls autoPlay playsInline className="relative z-10 w-full h-full object-contain" />
                <div className="absolute top-0 inset-x-0 h-1" style={{ background: accent }} />
              </div>
              <div className="flex items-center gap-4 px-6 py-4" style={{ background: 'linear-gradient(135deg,#250514,#3d0a24)' }}>
                <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-black text-white" style={{ background: accent + '33' }}>{reviewerInitial(videoReview.name)}</span>
                <div className="flex-1">
                  <p className="text-white font-black text-sm">{videoReview.name}</p>
                  <p className="text-white/50 text-xs">{videoReview.occasion}</p>
                </div>
                <div className="flex gap-0.5" role="img" aria-label={`${videoReview.rating} out of 5 stars`}>{[1,2,3,4,5].map(s=><Star key={s} size={12} fill={s <= videoReview.rating ? '#f59e0b' : 'rgba(255,255,255,0.2)'} stroke="none" />)}</div>
              </div>
            </motion.div>
            <button
              className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm text-white hover:bg-white/30 transition-colors"
              onClick={() => setVideoReview(null)}
            >✕</button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default function TheatresPage() {
  const { data: theatres, isLoading, isError, refetch } = useTheatres()

  const [active, setActive]         = useState(0)
  const [showDetails, setShowDetails] = useState(false)
  const [autoPaused, setAutoPaused]   = useState(false)
  const [lightbox, setLightbox]       = useState<string | null>(null)
  const isPaused = showDetails || autoPaused
  const count    = theatres?.length ?? 0

  const go = useCallback(
    (dir: 1 | -1) => {
      if (!count) return
      setActive((i) => (i + dir + count) % count)
    },
    [count],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft')  go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const upcoming = useMemo(() => {
    if (!theatres?.length) return []
    return Array.from({ length: theatres.length - 1 }, (_, i) => {
      const index = (active + 1 + i) % theatres.length
      return { theatre: theatres[index], index }
    })
  }, [theatres, active])

  const current = theatres?.[active]
  const id      = getIdentity(current)

  return (
    <div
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
      <Seo
        title="Our Private Theatres | BOB Talkies Hyderabad"
        description="Explore 5 premium private theatres in Hyderabad — from intimate 2-person suites to grand 40-person celebration halls. 4K, Dolby Atmos, full decoration and photography."
        canonical="/theatres"
      />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap');
        @keyframes tp-progress { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        @keyframes tp-rise     { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes tp-card     { from { opacity: 0; transform: translateX(48px) } to { opacity: 1; transform: translateX(0) } }
        @keyframes tp-zoom     { from { transform: scale(1.08) } to { transform: scale(1) } }
        .tp-rise { animation: tp-rise .8s cubic-bezier(.2,.7,.2,1) both }
        .tp-card { animation: tp-card .7s cubic-bezier(.2,.7,.2,1) both }
        .tp-zoom { animation: tp-zoom 1.6s ease-out both }
        .tp-hero:hover .tp-progress { animation-play-state: paused }
        @media (prefers-reduced-motion: reduce) {
          .tp-rise, .tp-card, .tp-zoom { animation: none }
        }
      `}</style>

      {/* no top padding: the hero photo runs behind the transparent header */}
      <PageShell fullWidth className="!pt-0">
        {isError ? (
          <div className="min-h-screen flex items-center justify-center px-4">
            <ErrorState title="Failed to Load Theatres" retry={refetch} />
          </div>
        ) : isLoading || !current ? (
          <div className="min-h-screen animate-pulse" aria-busy="true" aria-label="Loading theatres" />
        ) : (
          <section
            className="tp-hero relative min-h-screen w-full overflow-hidden bg-[#1a0530] text-white"
            aria-roledescription="carousel"
            aria-label="Private theatres"
          >
            {/* hero photo fades into the page plum at the bottom, like the home page */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-40" style={{ background: 'linear-gradient(to bottom, rgba(67,9,72,0), #430948)' }} />
            {/* ── Background images (cross-fade) ── */}
            {theatres!.map((t, i) => {
              const tid = getIdentity(t)
              return (
                <div
                  key={t.id}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${i === active ? 'opacity-100' : 'opacity-0'}`}
                  aria-hidden={i !== active}
                >
                  <img
                    key={i === active ? `on-${active}` : `off-${i}`}
                    src={t.images[0]}
                    alt={`${t.name} private theatre`}
                    className={`h-full w-full object-cover ${i === active ? 'tp-zoom' : ''}`}
                    loading={i === 0 ? 'eager' : 'lazy'}
                  />
                  {/* Per-theatre colour tint */}
                  <div className="absolute inset-0" style={{ background: `linear-gradient(120deg, ${tid.accent}59 0%, ${tid.accent}24 50%, ${tid.accent}0f 100%), ${tid.tint}` }} />
                </div>
              )
            })}

            {/* Legibility overlays */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/25 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/35" />

            {/* ── Top progress bar — theatre accent colour ── */}
            <div className="absolute left-0 right-0 top-0 z-20 h-[3px] bg-white/10">
              <div
                key={active}
                className="tp-progress h-full origin-left"
                style={{
                  background: id.accent,
                  animation: `tp-progress ${AUTOPLAY_MS}ms linear forwards`,
                  animationPlayState: isPaused ? 'paused' : 'running',
                }}
                onAnimationEnd={() => { if (!isPaused) go(1) }}
              />
            </div>

            {/* ── Content ── */}
            <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px] flex-col justify-end px-6 pb-28 pt-32 md:px-12 lg:block lg:pb-0 lg:pt-0">

              {/* Left: slide text */}
              <div
                key={current.id}
                className="max-w-xl lg:absolute lg:left-12 lg:top-1/2 lg:-translate-y-[6%]"
              >
                {/* Identity badge */}
                <div className="tp-rise mb-4" style={{ animationDelay: '.02s' }}>
                  <span
                    className="inline-block rounded-full px-3 py-1 text-[9px] font-black tracking-[0.28em] uppercase text-white"
                    style={{ background: id.accent }}
                  >
                    {id.label}
                  </span>
                </div>

                {/* Accent bar — theatre colour */}
                <span
                  className="tp-rise mb-4 block h-[2.5px] w-6 rounded-full"
                  style={{ background: id.accent, animationDelay: '.06s' }}
                />

                <p className="tp-rise text-base text-white/90 md:text-lg" style={{ animationDelay: '.12s' }}>
                  {guestRangeText(current)} · {current.screenSize}
                </p>

                <h1
                  className="tp-rise mt-2 text-6xl uppercase leading-[0.95] tracking-wide md:text-7xl lg:text-8xl"
                  style={{ fontFamily: CONDENSED, color: id.accent, animationDelay: '.20s' }}
                >
                  {current.name}
                </h1>

                {/* Product description from identity map */}
                <p
                  className="tp-rise mt-4 max-w-sm text-base font-medium leading-snug"
                  style={{ color: id.accent, animationDelay: '.28s' }}
                >
                  {id.desc}
                </p>


                <div className="tp-rise mt-7 flex flex-wrap items-center gap-4" style={{ animationDelay: '.40s' }}>
                  <Link
                    to={`/theatres/${current.slug}`}
                    className="rounded-full px-8 py-3.5 text-[14px] font-medium uppercase tracking-normal text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all hover:scale-105 hover:brightness-110"
                    style={{ background: id.accent }}
                  >
                    Discover Theatre
                  </Link>
                  <button
                    type="button"
                    onClick={() => { setShowDetails(true); setAutoPaused(true) }}
                    className="flex items-center gap-2 rounded-full border bg-black/40 px-5 py-3 text-[14px] font-semibold uppercase tracking-normal backdrop-blur-sm transition-colors hover:bg-black/60"
                    style={{ borderColor: id.accent, color: id.accent }}
                  >
                    <Images size={13} /> Gallery
                  </button>
                  <span className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/60" style={{ ['--tp-accent' as string]: id.accent }}>
                    From <PriceTag paise={current.startingPricePaise} prefix="" className="[&>span]:!text-[var(--tp-accent)]" />
                  </span>
                </div>
              </div>

              {/* ── Right: upcoming theatre cards ── */}
              <div className="mt-10 lg:absolute lg:bottom-[24%] lg:left-[44%] lg:right-0 lg:mt-0 lg:overflow-hidden lg:py-4">
                <div
                  key={active}
                  className="flex gap-4 overflow-x-auto pb-2 lg:overflow-visible lg:pb-0"
                  role="list"
                >
                  {upcoming.map(({ theatre, index }, i) => {
                    const uid = getIdentity(theatre)
                    return (
                      <button
                        key={theatre.id}
                        role="listitem"
                        type="button"
                        onClick={() => setActive(index)}
                        aria-label={`Show ${theatre.name}`}
                        className="tp-card group relative h-64 w-44 shrink-0 overflow-hidden rounded-3xl text-left shadow-[0_18px_30px_-10px_rgba(0,0,0,0.65)] outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:ring-2 xl:h-72 xl:w-48"
                        style={{
                          animationDelay: `${i * 0.07}s`,
                          ['--tw-ring-color' as string]: uid.accent,
                          boxShadow: `0 18px 30px -10px rgba(0,0,0,0.65), 0 0 0 0 ${uid.glow}`,
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = `0 22px 36px -10px rgba(0,0,0,0.70), 0 0 20px 2px ${uid.glow}` }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = `0 18px 30px -10px rgba(0,0,0,0.65), 0 0 0 0 ${uid.glow}` }}
                      >
                        <img
                          src={theatre.images[0]}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                          loading="lazy"
                        />
                        {/* Base gradient */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                        {/* Theatre colour tint */}
                        <div className="absolute inset-0" style={{ background: uid.tint }} />

                        {/* Identity badge — top left */}
                        <div className="absolute top-3 left-3">
                          <span
                            className="inline-block rounded-full px-2.5 py-[3px] text-[8px] font-black tracking-[0.22em] uppercase text-white"
                            style={{ background: uid.accent }}
                          >
                            {uid.label}
                          </span>
                        </div>

                        {/* Bottom info */}
                        <div className="absolute inset-x-0 bottom-0 p-4">
                          {/* Accent line */}
                          <span
                            className="mb-2 block h-[2px] w-4 rounded-full"
                            style={{ background: uid.accent }}
                          />
                          <p className="text-[11px] text-white/75">
                            {guestRangeText(theatre)}
                          </p>
                          <p
                            className="mt-1 text-xl uppercase leading-[1.05] tracking-wide text-white"
                            style={{ fontFamily: CONDENSED }}
                          >
                            {theatre.name}
                          </p>
                        </div>

                        {/* Bottom accent stripe */}
                        <div
                          className="absolute bottom-0 left-0 right-0 h-[3px] opacity-70"
                          style={{ background: uid.accent }}
                        />
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* ── Controls: arrows + progress + counter + pause ── */}
              <div
                className={`absolute inset-x-6 flex items-center gap-4 md:inset-x-12 lg:inset-x-auto lg:left-[44%] lg:right-12 transition-all duration-500 ${
                  showDetails ? 'bottom-[calc(60vh+8px)]' : 'bottom-8 lg:bottom-[9%]'
                }`}
              >
                {[
                  { fn: () => go(-1), icon: <ChevronLeft size={18} />,  label: 'Previous theatre' },
                  { fn: () => go(1),  icon: <ChevronRight size={18} />, label: 'Next theatre' },
                  {
                    fn: () => setAutoPaused(p => !p),
                    icon: autoPaused ? <Play size={16} /> : <Pause size={16} />,
                    label: autoPaused ? 'Resume' : 'Pause',
                  },
                ].map((btn, bi) => (
                  <button
                    key={bi}
                    type="button"
                    onClick={btn.fn}
                    aria-label={btn.label}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/50 text-white transition-all"
                    onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = id.accent; el.style.color = id.accent }}
                    onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = 'rgba(255,255,255,0.5)'; el.style.color = 'white' }}
                  >
                    {btn.icon}
                  </button>
                ))}

                <div className="relative mx-2 hidden h-px flex-1 bg-white/30 sm:block">
                  <div
                    className="absolute left-0 top-0 h-px transition-all duration-700"
                    style={{ width: `${((active + 1) / count) * 100}%`, background: id.accent }}
                  />
                </div>

                <span
                  className="ml-auto text-5xl leading-none tracking-wide sm:ml-0"
                  style={{ fontFamily: CONDENSED, color: id.accent }}
                  aria-live="polite"
                >
                  {pad(active + 1)}
                </span>
              </div>

            </div>

            {/* ── Details drawer ── */}
            <div
              className={`absolute inset-x-0 bottom-0 z-30 transition-transform duration-500 ease-in-out ${showDetails ? 'translate-y-0' : 'translate-y-full'}`}
              style={{ height: '60vh' }}
            >
              <div
                className="h-full overflow-y-auto backdrop-blur-md border-t px-6 pt-5 pb-8 md:px-12 [&::-webkit-scrollbar]:hidden"
                style={{ scrollbarWidth: 'none', background: 'rgba(10,5,20,0.90)', borderColor: `${id.accent}30` }}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-block rounded-full px-2.5 py-1 text-[8px] font-black tracking-[0.24em] uppercase text-white"
                      style={{ background: id.accent }}
                    >
                      {id.label}
                    </span>
                    <div>
                      <p className="text-xs uppercase tracking-widest text-white/40 mb-0.5">Gallery & Details</p>
                      <p className="text-white font-semibold text-lg" style={{ fontFamily: CONDENSED }}>{current?.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setShowDetails(false); setAutoPaused(false) }}
                    aria-label="Close details"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 text-white/70 hover:text-white hover:border-white/60 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Identity description */}
                <p className="text-sm font-semibold mb-4" style={{ color: id.accent }}>{id.desc}</p>

                {/* Image gallery */}
                <div className="flex gap-3 mb-6 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
                  {current?.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLightbox(img)}
                      className="shrink-0 group relative overflow-hidden rounded-xl focus-visible:ring-2"
                      style={{ width: 200, height: 120, ['--tw-ring-color' as string]: id.accent }}
                    >
                      <img src={img} alt={`${current.name} view ${i + 1}`} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-xl" />
                      {/* Bottom accent on first image */}
                      {i === 0 && <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: id.accent }} />}
                    </button>
                  ))}
                </div>

                {/* Specs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5 pb-5 border-b border-white/10">
                  {[
                    { label: 'Screen',     value: current?.screenSize },
                    { label: 'Resolution', value: current?.resolution },
                    { label: 'Sound',      value: current?.soundSystem },
                    { label: 'Seating',    value: current?.seatingType || CONFIRM_TEXT },
                  ].map(s => (
                    <div key={s.label}>
                      <p className="text-[9px] uppercase tracking-widest mb-1" style={{ color: `${id.accent}99` }}>{s.label}</p>
                      <p className="text-white text-sm font-medium leading-snug">{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(current ? theatreFacts(current) : []).map(f => (
                    <span
                      key={f}
                      className="text-[11px] rounded-full px-3 py-1"
                      style={{ color: id.accent, border: `1px solid ${id.accent}40`, background: `${id.accent}0d` }}
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Lightbox ── */}
            {lightbox && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
                onClick={() => setLightbox(null)}
              >
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  aria-label="Close image"
                  className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white hover:border-white transition-colors"
                >
                  <X size={18} />
                </button>
                <img
                  src={lightbox.replace('w=1920', 'w=2400').replace('w=1200', 'w=1920')}
                  alt="Theatre"
                  className="max-h-[90vh] max-w-[95vw] rounded-2xl object-contain shadow-2xl"
                  onClick={e => e.stopPropagation()}
                />
              </div>
            )}
          </section>
        )}

        {/* Per-theatre reviews */}
        {current && (
          <TheatreReviewsSection
            theatreSlug={current.slug}
            accent={getIdentity(current).accent}
            fallbackImage={current.images[0] ?? ''}
          />
        )}
      </PageShell>
    </div>
  )
}
