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
const fmt = (s: number) => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`

function igEmbedUrl(url: string): string | null {
  const m = url.match(/instagram\.com\/(reel|p)\/([A-Za-z0-9_-]+)/)
  if (!m) return null
  return `https://www.instagram.com/${m[1]}/${m[2]}/embed/`
}

function VideoOverlayContent({ src, accent }: { src: string; accent: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentT, setCurrentT] = useState(0)
  const [dur, setDur] = useState(0)
  const [showCtrl, setShowCtrl] = useState(true)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function bumpControls(isPlaying: boolean) {
    setShowCtrl(true)
    clearTimeout(hideTimer.current)
    if (isPlaying) hideTimer.current = setTimeout(() => setShowCtrl(false), 2500)
  }

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  function toggle() {
    const v = videoRef.current
    if (!v) return
    if (v.paused) v.play(); else v.pause()
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const v = videoRef.current
    if (!v || !v.duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    v.currentTime = ((e.clientX - rect.left) / rect.width) * v.duration
    e.stopPropagation()
  }

  const embed = igEmbedUrl(src)
  if (embed) {
    return (
      <div className="relative bg-[#0d0618] flex" style={{ aspectRatio: '9/16', maxHeight: '70vh' }}>
        <div className="absolute top-0 inset-x-0 h-1 z-10" style={{ background: accent }} />
        <iframe src={embed} className="w-full h-full border-0" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen />
      </div>
    )
  }

  return (
    <div
      className="relative bg-[#0d0618] cursor-pointer select-none"
      style={{ aspectRatio: '16/9' }}
      onClick={toggle}
      onMouseMove={() => bumpControls(playing)}
      onTouchStart={() => bumpControls(playing)}
    >
      <div className="absolute top-0 inset-x-0 h-1 z-20" style={{ background: accent }} />

      <video
        ref={videoRef}
        src={src}
        autoPlay
        playsInline
        className="w-full h-full object-contain"
        onTimeUpdate={() => {
          const v = videoRef.current
          if (!v) return
          setCurrentT(v.currentTime)
          setProgress(v.duration ? (v.currentTime / v.duration) * 100 : 0)
        }}
        onLoadedMetadata={() => setDur(videoRef.current?.duration ?? 0)}
        onPlay={() => { setPlaying(true); bumpControls(true) }}
        onPause={() => { setPlaying(false); setShowCtrl(true); clearTimeout(hideTimer.current) }}
        onEnded={() => { setPlaying(false); setShowCtrl(true) }}
      />

      {/* centre play/pause badge */}
      <AnimatePresence>
        {(!playing || showCtrl) && (
          <motion.span
            key={playing ? 'p' : 'r'}
            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-10"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm border-2 border-white/40 shadow-lg">
              {playing
                ? <Pause size={24} fill="white" stroke="none" />
                : <Play  size={24} fill="white" stroke="none" className="ml-1" />}
            </span>
          </motion.span>
        )}
      </AnimatePresence>

      {/* bottom control bar */}
      <AnimatePresence>
        {showCtrl && (
          <motion.div
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-0 bottom-0 z-20 px-4 pb-3 pt-10 bg-gradient-to-t from-black/85 to-transparent"
            onClick={e => e.stopPropagation()}
          >
            {/* scrubber */}
            <div className="relative h-1 rounded-full bg-white/25 cursor-pointer mb-3" onClick={seek}>
              <div className="h-full rounded-full" style={{ width: `${progress}%`, background: accent }} />
              <span
                className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 border-white shadow"
                style={{ left: `${progress}%`, background: accent }}
              />
            </div>
            {/* play button + time */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggle}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 hover:bg-white/25 transition-colors"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing
                  ? <Pause size={15} fill="white" stroke="none" />
                  : <Play  size={15} fill="white" stroke="none" className="ml-0.5" />}
              </button>
              <span className="text-[11px] tabular-nums text-white/75">{fmt(currentT)} / {fmt(dur)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const FALLBACK = IDENTITY['delight']

function getIdentity(theatre?: Theatre) {
  if (!theatre) return FALLBACK
  return IDENTITY[theatre.slug] ?? FALLBACK
}

// ─── Static fallback reviews shown when DB has fewer than 3 ─────────────────

const STATIC_REVIEWS: Record<string, Review[]> = {
  delight: [
    { id: 's-delight-1', name: 'Riya S.', rating: 5, occasion: 'Anniversary', text: "Celebrated our first anniversary here and it was beyond perfect. Candles, rose petals, our favourite songs — every detail was taken care of. We felt like royalty!", theatreName: 'Delight', theatreSlug: 'delight', photo: '', video: '', date: '2024-11-10' },
    { id: 's-delight-2', name: 'Arjun M.', rating: 5, occasion: 'Date Night', text: "Surprised my girlfriend here and she absolutely loved it. The intimate setup, the giant screen, the cosy seating — everything was spot on. Will definitely be back.", theatreName: 'Delight', theatreSlug: 'delight', photo: '', video: '', date: '2024-10-22' },
    { id: 's-delight-3', name: 'Sneha P.', rating: 5, occasion: 'Birthday', text: "My husband planned this as a birthday surprise and I literally cried happy tears. The decoration was stunning and the team made sure everything was flawless.", theatreName: 'Delight', theatreSlug: 'delight', photo: '', video: '', date: '2024-09-14' },
  ],
  heavens: [
    { id: 's-heavens-1', name: 'Karan T.', rating: 5, occasion: 'Birthday', text: "Booked Heavens for my mom's 50th birthday with our whole family. The space was gorgeous, the sound was incredible and the team went above and beyond for us.", theatreName: 'Heavens', theatreSlug: 'heavens', photo: '', video: '', date: '2024-12-02' },
    { id: 's-heavens-2', name: 'Divya R.', rating: 5, occasion: 'Anniversary', text: "Heavens truly lives up to its name. We watched our wedding video on that massive screen surrounded by flowers — a memory we will cherish forever.", theatreName: 'Heavens', theatreSlug: 'heavens', photo: '', video: '', date: '2024-11-18' },
    { id: 's-heavens-3', name: 'Rahul K.', rating: 5, occasion: 'Proposal', text: "She said yes! The team at BOB Talkies set up the most beautiful proposal setup I could have imagined. Every single guest was blown away.", theatreName: 'Heavens', theatreSlug: 'heavens', photo: '', video: '', date: '2024-10-05' },
  ],
  filmdom: [
    { id: 's-filmdom-1', name: 'Preethi N.', rating: 5, occasion: 'Birthday', text: "Filmdom is on another level. The cinematic feel, the Dolby-quality sound, the huge screen — my friends could not stop talking about it for weeks.", theatreName: 'Filmdom', theatreSlug: 'filmdom', photo: '', video: '', date: '2024-11-29' },
    { id: 's-filmdom-2', name: 'Vikram S.', rating: 5, occasion: 'Group Outing', text: "Came here for a college reunion of 10 people and it was an absolute blast. Everyone had the best seats in the house and the experience was premium all the way.", theatreName: 'Filmdom', theatreSlug: 'filmdom', photo: '', video: '', date: '2024-10-15' },
    { id: 's-filmdom-3', name: 'Ananya B.', rating: 5, occasion: 'Anniversary', text: "Filmdom is hands down the best private theatre in Hyderabad. The decoration, the food arrangement, the staff — everything was 10 out of 10.", theatreName: 'Filmdom', theatreSlug: 'filmdom', photo: '', video: '', date: '2024-09-28' },
  ],
  cosmos: [
    { id: 's-cosmos-1', name: 'Suresh L.', rating: 5, occasion: 'Birthday', text: "Cosmos was the perfect birthday venue for our group of 15. The staff were incredibly professional and made sure every moment was memorable.", theatreName: 'Cosmos', theatreSlug: 'cosmos', photo: '', video: '', date: '2024-12-01' },
    { id: 's-cosmos-2', name: 'Meena V.', rating: 5, occasion: 'Anniversary', text: "We have tried a few private theatres before but Cosmos is on a completely different level. The ambience, the screen quality, the overall experience — absolutely fantastic.", theatreName: 'Cosmos', theatreSlug: 'cosmos', photo: '', video: '', date: '2024-11-08' },
    { id: 's-cosmos-3', name: 'Aditya R.', rating: 5, occasion: 'Farewell', text: "Booked Cosmos for a farewell party and everyone was amazed. The flexibility the team showed and the quality of everything made the evening truly special.", theatreName: 'Cosmos', theatreSlug: 'cosmos', photo: '', video: '', date: '2024-10-19' },
  ],
  'vibe-hall': [
    { id: 's-vibe-1', name: 'Nisha G.', rating: 5, occasion: 'Baby Shower', text: "Vibe Hall was perfect for our baby shower. 30 guests and everyone had an amazing time. The setup team transformed the space beautifully and the experience was seamless.", theatreName: 'Vibe Hall', theatreSlug: 'vibe-hall', photo: '', video: '', date: '2024-11-25' },
    { id: 's-vibe-2', name: 'Rohan D.', rating: 5, occasion: 'Corporate Event', text: "Used Vibe Hall for our team outing and it was a massive hit. Great screen, great sound, great food arrangement — the whole experience was top class.", theatreName: 'Vibe Hall', theatreSlug: 'vibe-hall', photo: '', video: '', date: '2024-10-30' },
    { id: 's-vibe-3', name: 'Pooja M.', rating: 5, occasion: 'Birthday', text: "My daughter's 18th birthday party at Vibe Hall was everything we dreamed of. The staff exceeded our expectations at every step. 100% recommend to anyone!", theatreName: 'Vibe Hall', theatreSlug: 'vibe-hall', photo: '', video: '', date: '2024-09-20' },
  ],
}

// ─── Per-theatre reviews ──────────────────────────────────────────────────────

function TheatreReviewsSection({ theatreSlug, accent, fallbackImage }: { theatreSlug: string; accent: string; fallbackImage: string }) {
  const apiReviews = useTheatreReviews(theatreSlug)
  const staticReviews = STATIC_REVIEWS[theatreSlug] ?? []
  // Show API reviews first; pad with static ones if DB has fewer than 3
  const reviews = apiReviews.length >= 3
    ? apiReviews
    : [...apiReviews, ...staticReviews.filter(s => !apiReviews.some(a => a.name === s.name))].slice(0, Math.max(apiReviews.length + staticReviews.length, 3))
  const [videoReview, setVideoReview] = useState<Review | null>(null)

  if (!reviews.length) return null
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length

  return (
    <>
      <section className="relative py-14 overflow-hidden">
        {/* ambient glows matching the page style */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 left-1/4 h-80 w-80 rounded-full blur-3xl" style={{ background: accent + '10' }} />
          <div className="absolute bottom-0 right-10 h-60 w-60 rounded-full blur-3xl" style={{ background: accent + '0c' }} />
        </div>

        <div className="relative max-w-[1600px] mx-auto px-6 md:px-12">

          {/* ── Header — same badge style as the details drawer ── */}
          <AnimatePresence mode="wait">
            <motion.div
              key={theatreSlug}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45 }}
              className="mb-8"
            >
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="inline-block rounded-full px-3 py-1 text-[8px] font-black tracking-[0.26em] uppercase text-white"
                  style={{ background: accent }}
                >
                  GUEST REVIEWS
                </span>
                <div className="flex items-center gap-1.5">
                  {[1,2,3,4,5].map(s => <Star key={s} size={12} fill={s <= Math.round(average) ? accent : 'rgba(255,255,255,0.2)'} stroke="none" />)}
                  <span className="text-sm font-black text-white ml-1">{average.toFixed(1)}</span>
                  <span className="text-xs text-white/50">· {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span>
                </div>
              </div>
              <h2
                className="text-3xl md:text-4xl font-black uppercase text-white leading-none"
                style={{ fontFamily: CONDENSED }}
              >
                What Our Guests Say
              </h2>
            </motion.div>
          </AnimatePresence>

          {/* ── Reviews grid ── */}
          <AnimatePresence mode="wait">
            <motion.div
              key={theatreSlug + '-grid'}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {reviews.map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="group relative flex flex-col rounded-2xl overflow-hidden"
                  style={{
                    background: 'rgba(10,5,20,0.80)',
                    backdropFilter: 'blur(16px)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    boxShadow: `0 18px 30px -10px rgba(0,0,0,0.65)`,
                    transition: 'box-shadow 0.3s, transform 0.3s',
                  }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = `0 22px 36px -10px rgba(0,0,0,0.70), 0 0 24px 2px ${accent}22`; el.style.transform = 'translateY(-4px)' }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = `0 18px 30px -10px rgba(0,0,0,0.65)`; el.style.transform = 'translateY(0)' }}
                >
                  <div className="flex flex-col flex-1 p-5 gap-4">
                    {/* Reviewer row */}
                    <div className="flex items-center gap-3">
                      {/* Profile avatar */}
                      <span
                        aria-hidden
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-black text-white"
                        style={{ background: accent + '33', border: `2px solid ${accent}66` }}
                      >{reviewerInitial(r.name)}</span>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-black text-white text-sm leading-tight">{r.name}</p>
                          {r.occasion && (
                            <span
                              className="inline-block rounded-full px-2 py-[2px] text-[8px] font-black tracking-[0.18em] uppercase text-white"
                              style={{ background: accent }}
                            >{r.occasion}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex gap-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
                            {[1,2,3,4,5].map(s => <Star key={s} size={10} fill={s <= r.rating ? accent : 'rgba(255,255,255,0.2)'} stroke="none" />)}
                          </div>
                          {r.video && (
                            <button
                              type="button"
                              onClick={() => setVideoReview(r)}
                              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold text-white transition-opacity hover:opacity-80"
                              style={{ background: accent + '33', border: `1px solid ${accent}55` }}
                            >
                              <Play size={7} fill="white" stroke="none" /> Watch Reel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quote */}
                    <p className="text-white/75 text-sm leading-relaxed flex-1">
                      <span className="text-xl font-serif leading-none mr-0.5" style={{ color: accent }}>"</span>
                      {r.text}
                      <span className="text-xl font-serif leading-none ml-0.5" style={{ color: accent }}>"</span>
                    </p>
                  </div>

                  {/* Bottom accent stripe */}
                  <div className="h-[3px]" style={{ background: `linear-gradient(90deg,${accent},${accent}44)` }} />
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* ── Video overlay — same spring modal style as the page ── */}
      <AnimatePresence>
        {videoReview && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setVideoReview(null)}
          >
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />
            <motion.div
              className="relative z-10 w-full max-w-lg rounded-3xl overflow-hidden"
              initial={{ scale: 0.88, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.88, y: 40 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              onClick={e => e.stopPropagation()}
              style={{ boxShadow: `0 32px 80px rgba(0,0,0,0.6), 0 0 0 1.5px ${accent}` }}
            >
              <VideoOverlayContent key={videoReview.id} src={videoReview.video ?? ''} accent={accent} />

              {/* Reviewer footer — matches the drawer header style */}
              <div
                className="flex items-center gap-3 px-5 py-3.5 border-t"
                style={{ background: 'rgba(10,5,20,0.95)', borderColor: accent + '30' }}
              >
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                  style={{ background: accent + '33', border: `1.5px solid ${accent}55` }}
                >{reviewerInitial(videoReview.name)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-black text-sm leading-tight">{videoReview.name}</p>
                  <p className="text-white/45 text-[10px] uppercase tracking-widest">{videoReview.occasion}</p>
                </div>
                <div className="flex gap-0.5" role="img" aria-label={`${videoReview.rating} out of 5 stars`}>
                  {[1,2,3,4,5].map(s => <Star key={s} size={11} fill={s <= videoReview.rating ? accent : 'rgba(255,255,255,0.2)'} stroke="none" />)}
                </div>
              </div>
            </motion.div>

            {/* Close button — matches the lightbox close button */}
            <button
              type="button"
              aria-label="Close video"
              className="absolute top-5 right-5 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white hover:border-white transition-colors"
              onClick={() => setVideoReview(null)}
            >
              <X size={18} />
            </button>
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
                        className="tp-card group relative h-36 w-56 shrink-0 overflow-hidden rounded-2xl text-left shadow-[0_18px_30px_-10px_rgba(0,0,0,0.65)] outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:ring-2 xl:h-40 xl:w-64"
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
                        <div className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-6 bg-gradient-to-t from-black/70 to-transparent">
                          <div className="flex items-end justify-between gap-2">
                            <p
                              className="text-lg uppercase leading-tight tracking-wide text-white"
                              style={{ fontFamily: CONDENSED }}
                            >
                              {theatre.name}
                            </p>
                            <p className="shrink-0 text-[10px] text-white/70 mb-0.5">
                              {guestRangeText(theatre)}
                            </p>
                          </div>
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
