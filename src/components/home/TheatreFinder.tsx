import { usePickerDraft } from '@/features/booking/draft'
import { noTheatreFitMessage } from '@/features/catalog/theatre'
import { TheatreCover } from '@/components/ui/TheatreCover'
import { useMemo, useState, useRef } from 'react'
import { motion, useInView, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { Users, ChevronRight, Sparkles, Minus, Plus, CalendarDays } from 'lucide-react'
import { CinemaFloatBackground } from './CinemaFloatBackground'
import { useTheatres, useOccasionsOfKind } from '@/features/catalog/api'
import { guestRangeText } from '@/features/catalog/theatre'
import { useToast } from '@/components/ui/Toast'
import type { Theatre } from '@/schemas/theatre'

const LOOK: Record<string, { label: string; accent: string; image: string }> = {
  delight: { label: 'INTIMATE', accent: '#f43f5e', image: '/images/delight.jpg' },
  heavens: { label: 'STYLISH', accent: '#a78bfa', image: '/images/heavens.jpg' },
  filmdom: { label: 'CINEMATIC', accent: '#fbbf24', image: '/images/filmdom.jpg' },
  cosmos: { label: 'GRAND', accent: '#818cf8', image: '/images/cosmos.jpg' },
  'vibe-hall': { label: 'PARTY HALL', accent: '#34d399', image: '/images/vibe-hall.jpg' },
}
const DEFAULT_LOOK = { label: 'PRIVATE THEATRE', accent: '#a78bfa', image: '' }

interface FinderTheatre {
  slug: string
  name: string
  label: string
  capacity: string
  minGuests: number
  maxGuests: number
  desc: string
  /** its two cover photos (or the built-in picture) */
  images: string[]
  accent: string
}

function toFinderTheatre(t: Theatre): FinderTheatre {
  const look = LOOK[t.slug] ?? DEFAULT_LOOK
  return {
    slug: t.slug,
    name: t.name,
    label: look.label,
    capacity: guestRangeText(t, 'guests'),
    // its min to max guests; more than the max is asked inside the booking (lib/moreGuests.ts)
    minGuests: t.capacityMin,
    maxGuests: t.capacityMax,
    desc: t.tagline || t.description,
    images: t.images.length ? t.images.slice(0, 2) : [look.image].filter(Boolean),
    accent: look.accent,
  }
}

const middle = (t: FinderTheatre) => (t.minGuests + t.maxGuests) / 2

function rankTheatres(theatres: FinderTheatre[], guests: number): FinderTheatre[] {
  const fits = theatres.filter((t) => guests >= t.minGuests && guests <= t.maxGuests)
  if (fits.length) {
    return [...fits].sort((a, b) => Math.abs(middle(a) - guests) - Math.abs(middle(b) - guests) || a.maxGuests - b.maxGuests)
  }
  // nothing fits: show nothing (never a theatre that cannot hold the group)
  return []
}

export function TheatreFinder() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px 18% 0px' })
  const navigate = useNavigate()
  const { toast } = useToast()

  const [guests, setGuests] = useState(4)
  const [date, setDate] = useState('')
  const [occasionSlug, setOccasionSlug] = useState('')
  const [showResult, setShowResult] = useState(false)
  usePickerDraft({ occasion: occasionSlug, guests, date }, 4)

  const { data } = useTheatres()
  const celebrations = useOccasionsOfKind('celebration')
  const entertainment = useOccasionsOfKind('entertainment')
  const occasionGroups = [
    { title: 'Celebrations', items: celebrations },
    { title: 'Entertainment', items: entertainment },
  ].filter((g) => g.items.length > 0)
  const theatres = useMemo(() => (data ?? []).map(toFinderTheatre), [data])
  const ranked = rankTheatres(theatres, guests)
  // 1–80 via the +/- buttons, the slider or by typing; theatre capacity is checked by the ranking and the booking flow
  const MAX_GUESTS = 80
  const [draft, setDraft] = useState<string | null>(null) // text being typed, null = show the committed number
  const setG = (n: number) => {
    if (!Number.isFinite(n)) return
    setGuests(Math.min(MAX_GUESTS, Math.max(1, Math.round(n))))
    setDraft(null)
    setShowResult(false)
  }
  const commitDraft = () => {
    if (draft === null) return
    const n = parseInt(draft, 10)
    if (Number.isNaN(n)) setDraft(null)
    else setG(n)
  }

  const today = new Date().toISOString().split('T')[0]

  function validate(): boolean {
    if (!occasionSlug) {
      toast('warning', 'Select an occasion', 'Please choose what you are celebrating.')
      return false
    }
    if (!date) {
      toast('warning', 'Select a date', 'Please pick the date of your celebration.')
      return false
    }
    return true
  }

  function handleFind() {
    if (!validate()) return
    setShowResult(true)
  }

  function handleBook() {
    if (!validate()) return
    const params = new URLSearchParams()
    params.set('occasion', occasionSlug)
    params.set('guests', String(guests))
    params.set('date', date)
    navigate(`/book?${params.toString()}`)
  }

  return (
    <section ref={ref} className="relative overflow-x-clip pb-16 pt-6 md:pb-24 md:pt-8">
      <CinemaFloatBackground />

      <div className="relative mx-auto max-w-5xl px-4 md:px-6">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <div className="mb-1 flex items-center justify-center gap-2">
            <Sparkles size={18} className="text-[#d4a94a]" />
            <p className="font-cursive text-2xl text-[#c9933a] md:text-3xl">Experience Finder</p>
          </div>
          <h2 className="mb-2 text-2xl font-black leading-tight md:text-3xl lg:text-4xl">
            <span className="text-white">What Are You </span>
            <span className="text-[#ff9bb8]">Planning Today?</span>
          </h2>
          <motion.div
            className="mx-auto mt-3 h-[3px] rounded-full bg-[#d4a94a]"
            initial={{ width: 0 }}
            animate={inView ? { width: 40 } : {}}
            transition={{ delay: 0.3, duration: 0.5 }}
          />
          <p className="mx-auto mt-3 max-w-sm text-sm text-white/80">
            Tell us your group size and occasion — we'll find the best theatre for you.
          </p>
        </motion.div>

        {/* Boarding-pass style ticket */}
        <motion.div
          initial={{ opacity: 0, y: 32, rotate: -1.5 }}
          animate={inView ? { opacity: 1, y: 0, rotate: 0 } : {}}
          transition={{ delay: 0.1, duration: 0.7 }}
          className="relative mb-8 grid overflow-hidden rounded-[2rem] glass-card bg-white shadow-[0_28px_70px_rgba(107,35,152,0.2)] md:grid-cols-[280px_1fr]"
        >
          {/* Stub: guests */}
          <div className="relative bg-[linear-gradient(160deg,#5c1535_0%,#8b1a3a_100%)] p-7 text-white">
            <motion.span
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#f5bd61]/25 blur-2xl"
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden="true"
            />
            <label className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#f5d7a1]">
              <Users size={14} /> Number of Guests
            </label>
            <div className="relative mt-5 flex items-center justify-between gap-3">
              <button type="button" onClick={() => setG(guests - 1)} aria-label="Decrease group size" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"><Minus size={18} /></button>
              <div className="text-center">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_GUESTS}
                  value={draft ?? guests}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={commitDraft}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitDraft() } }}
                  aria-label="Number of guests"
                  className="block w-24 appearance-none rounded-lg bg-transparent text-center font-display text-6xl font-bold leading-none tabular-nums outline-none focus:bg-white/10 focus:ring-2 focus:ring-[#f5d7a1]/60 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
                />
                <span className="mt-1 block text-xs text-white/70">guests</span>
              </div>
              <button type="button" onClick={() => setG(guests + 1)} disabled={guests >= MAX_GUESTS} aria-label="Increase group size" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25 disabled:opacity-40"><Plus size={18} /></button>
            </div>
            <input
              type="range"
              min={1}
              max={MAX_GUESTS}
              value={guests}
              onChange={e => setG(Number(e.target.value))}
              aria-label="Number of guests slider"
              className="relative mt-6 w-full cursor-pointer"
              style={{ accentColor: '#f5d7a1' }}
            />
            <div className="relative mt-1 flex justify-between text-xs text-white/60"><span>1</span><span>{MAX_GUESTS}</span></div>

            {/* Date — below guests */}
            <div className="relative mt-6 border-t border-white/20 pt-5">
              <label className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#f5d7a1]">
                <CalendarDays size={13} /> Date
              </label>
              <input
                type="date"
                value={date}
                min={today}
                onChange={e => setDate(e.target.value)}
                className="w-full rounded-xl border border-white/20 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white placeholder-white/50 outline-none focus:border-[#f5d7a1] focus:ring-1 focus:ring-[#f5d7a1] [color-scheme:dark]"
              />
            </div>
          </div>

          {/* Perforation + notches */}
          <span className="pointer-events-none absolute left-[280px] top-0 hidden h-full w-0 border-l-2 border-dashed border-[#f0d0dc] md:block" aria-hidden="true" />
          <span className="pointer-events-none absolute left-[280px] -top-3 hidden h-6 w-6 -translate-x-1/2 rounded-full bg-[#faf3e6] md:block" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-3 left-[280px] hidden h-6 w-6 -translate-x-1/2 rounded-full bg-[#faf3e6] md:block" aria-hidden="true" />

          {/* Main: occasion + date + action */}
          <div className="p-7 md:p-8">
            {/* Occasion chips — dynamic from admin */}
            <label className="mb-4 block text-xs font-bold uppercase tracking-[0.2em] text-[#a81a3a]">Occasion</label>
            {/* Celebrations and Entertainment are separate lists: one group each */}
            <div className="space-y-4">
              {occasionGroups.map((group) => (
                <div key={group.title}>
                  <p className="mb-2 text-[11px] font-black uppercase tracking-[0.16em] text-[#a06a7c]">{group.title}</p>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map(c => (
                      <button
                        key={c.slug}
                        onClick={() => { setOccasionSlug(c.slug); setShowResult(false) }}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${occasionSlug === c.slug ? 'bg-[linear-gradient(135deg,#5c1535,#a81a3a)] text-white shadow-[0_8px_20px_rgba(50,16,95,0.28)]' : 'bg-[#fce8f0] text-[#5b2535] hover:bg-[#efe0f8]'}`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7">
              <button
                onClick={handleFind}
                className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] px-8 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(50,16,95,0.3)] transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                Find My Theatre <Sparkles size={14} />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Results */}
        <AnimatePresence>
          {showResult && ranked.length === 0 && (
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 rounded-2xl bg-white/10 px-4 py-4 text-center text-sm font-semibold text-white/80"
            >
              {noTheatreFitMessage((data ?? []), guests)}
            </motion.p>
          )}
          {showResult && ranked.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45 }}
            >
              <p className="mb-4 text-center text-sm font-semibold text-white/70">
                {ranked.length === 1
                  ? '1 theatre fits your group'
                  : `${ranked.length} theatres fit your group of ${guests}`}
              </p>
              <div className={`grid gap-4 ${ranked.length === 1 ? '' : ranked.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {ranked.map((t, i) => (
                  <motion.div
                    key={t.slug}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08, duration: 0.4 }}
                    className="overflow-hidden rounded-3xl bg-white shadow-[0_14px_40px_rgba(107,35,152,0.15)] ring-1 ring-[#f8dce4]"
                  >
                    <div className="group relative h-36 overflow-hidden">
                      <TheatreCover images={t.images} alt={t.name} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                      <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-white" style={{ background: t.accent }}>
                        {t.label}
                      </span>
                      {i === 0 && ranked.length > 1 && (
                        <span className="absolute right-3 top-3 rounded-full bg-[#f5d7a1] px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.15em] text-[#5c1535]">
                          Best Match
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-black text-[#3d0a24]">{t.name}</h3>
                      <p className="mb-2 text-xs font-semibold text-[#9a6575]">{t.capacity}</p>
                      <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-[#5b2535]">{t.desc}</p>
                      <button
                        type="button"
                        onClick={handleBook}
                        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] py-2.5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(50,16,95,0.28)] transition-transform hover:-translate-y-0.5"
                      >
                        Book {t.name} <ChevronRight size={13} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick theatre pills (shown when no result yet) */}
        <AnimatePresence>
          {!showResult && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-wrap justify-center gap-2"
            >
              {theatres.map(t => (
                <Link
                  key={t.slug}
                  to={`/theatres/${t.slug}`}
                  className="rounded-full bg-white/80 px-4 py-2 text-sm text-[#3d0a24] ring-1 ring-[#f5d5e0] backdrop-blur transition-transform hover:scale-105"
                >
                  {t.name}
                  <span className="ml-1.5 text-xs text-[#9a6575]">{t.capacity}</span>
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </section>
  )
}
