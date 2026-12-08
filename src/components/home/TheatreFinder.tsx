import { useMemo, useState, useRef } from 'react'
import { motion, useInView, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Users, ChevronRight, Sparkles, Minus, Plus } from 'lucide-react'
import { CinemaFloatBackground } from './CinemaFloatBackground'
import { useTheatres } from '@/features/catalog/api'
import { guestRangeText } from '@/features/catalog/theatre'
import type { Theatre } from '@/schemas/theatre'

/**
 * Look of each theatre in the finder (badge, colour, fallback photo). Names,
 * capacity, description and photos come from the theatres in the admin panel.
 */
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
  image: string
  accent: string
}

function toFinderTheatre(t: Theatre): FinderTheatre {
  const look = LOOK[t.slug] ?? DEFAULT_LOOK
  return {
    slug: t.slug,
    name: t.name,
    label: look.label,
    capacity: guestRangeText(t, 'guests'),
    minGuests: t.capacityMin,
    maxGuests: t.capacityMax,
    desc: t.tagline || t.description,
    image: t.images[0] ?? look.image,
    accent: look.accent,
  }
}

const OCCASIONS = ['Birthday', 'Anniversary', 'Proposal', 'Baby Shower', 'Friends Night', 'Sports Night', 'Movie Night', 'Corporate', 'Other']

const QUICK_PICKS = [
  { label: 'Couple Celebration',          guests: 2,  occasion: 'Anniversary'  },
  { label: 'Small Birthday Party',        guests: 6,  occasion: 'Birthday'     },
  { label: 'Sports Night with Friends',   guests: 15, occasion: 'Sports Night' },
  { label: 'Large Gathering / Vibe Hall', guests: 25, occasion: 'Friends Night'},
  { label: 'Corporate Team Event',        guests: 20, occasion: 'Corporate'    },
]

const middle = (t: FinderTheatre) => (t.minGuests + t.maxGuests) / 2

/**
 * Theatres for a group, best first.
 *  - Theatres whose guest range includes the group, the one where the group sits closest to the
 *    middle of the range first (10 guests: Filmdom 6–13 before Heavens 4–10, where they would be
 *    at the very limit); on a tie the smaller room.
 *  - No range includes the group: the smallest theatre that still holds them (a group below its
 *    minimum simply pays for the minimum), else the largest one.
 * Never a theatre too small for the group, and the same answer whatever order the theatres come in.
 */
function rankTheatres(theatres: FinderTheatre[], guests: number): FinderTheatre[] {
  const fits = theatres.filter((t) => guests >= t.minGuests && guests <= t.maxGuests)
  if (fits.length) {
    return [...fits].sort((a, b) => Math.abs(middle(a) - guests) - Math.abs(middle(b) - guests) || a.maxGuests - b.maxGuests)
  }
  const holds = theatres.filter((t) => t.maxGuests >= guests).sort((a, b) => a.maxGuests - b.maxGuests)
  if (holds.length) return holds.slice(0, 1)
  return [...theatres].sort((a, b) => b.maxGuests - a.maxGuests).slice(0, 1)
}

export function TheatreFinder() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px 18% 0px' })

  const [guests, setGuests] = useState(4)
  const [occasion, setOccasion] = useState('Birthday')
  const [showResult, setShowResult] = useState(false)

  const { data } = useTheatres()
  const theatres = useMemo(() => (data ?? []).map(toFinderTheatre), [data])
  const ranked = rankTheatres(theatres, guests)
  const setG = (n: number) => { setGuests(Math.min(40, Math.max(1, n))); setShowResult(false) }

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
                <motion.span key={guests} initial={{ scale: 1.25, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="block font-display text-6xl font-bold leading-none tabular-nums">{guests}</motion.span>
                <span className="mt-1 block text-xs text-white/70">guests</span>
              </div>
              <button type="button" onClick={() => setG(guests + 1)} aria-label="Increase group size" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"><Plus size={18} /></button>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              value={guests}
              onChange={e => setG(Number(e.target.value))}
              aria-label="Number of guests"
              className="relative mt-6 w-full cursor-pointer"
              style={{ accentColor: '#f5d7a1' }}
            />
            <div className="relative mt-1 flex justify-between text-xs text-white/60"><span>1</span><span>40</span></div>
          </div>

          {/* Perforation + notches */}
          <span className="pointer-events-none absolute left-[280px] top-0 hidden h-full w-0 border-l-2 border-dashed border-[#f0d0dc] md:block" aria-hidden="true" />
          <span className="pointer-events-none absolute left-[280px] -top-3 hidden h-6 w-6 -translate-x-1/2 rounded-full bg-[#faf3e6] md:block" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-3 left-[280px] hidden h-6 w-6 -translate-x-1/2 rounded-full bg-[#faf3e6] md:block" aria-hidden="true" />

          {/* Main: occasion + quick start + action */}
          <div className="p-7 md:p-8">
            <label className="mb-4 block text-xs font-bold uppercase tracking-[0.2em] text-[#a81a3a]">Occasion</label>
            <div className="flex flex-wrap gap-2">
              {OCCASIONS.map(o => (
                <button
                  key={o}
                  onClick={() => { setOccasion(o); setShowResult(false) }}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${occasion === o ? 'bg-[linear-gradient(135deg,#5c1535,#a81a3a)] text-white shadow-[0_8px_20px_rgba(50,16,95,0.28)]' : 'bg-[#fce8f0] text-[#5b2535] hover:bg-[#efe0f8]'}`}
                >
                  {o}
                </button>
              ))}
            </div>

            <div className="mt-6 border-t border-dashed border-[#f0d0dc] pt-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#c9933a]">Quick Start</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_PICKS.map(qp => (
                  <button
                    key={qp.label}
                    onClick={() => { setGuests(qp.guests); setOccasion(qp.occasion); setShowResult(false) }}
                    className="rounded-full border border-[#f5d5e0] bg-[#fff7e8] px-3.5 py-1.5 text-xs font-semibold text-[#8f6420] transition-transform hover:scale-105"
                  >
                    {qp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-7">
              <button
                onClick={() => setShowResult(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] px-8 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(50,16,95,0.3)] transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                Find My Theatre <Sparkles size={14} />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Results */}
        <AnimatePresence>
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
                    <div className="relative h-36 overflow-hidden">
                      <img src={t.image} alt={t.name} className="absolute inset-0 h-full w-full object-cover" />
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
                      <Link
                        to={`/theatres/${t.slug}`}
                        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] py-2.5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(50,16,95,0.28)] transition-transform hover:-translate-y-0.5"
                      >
                        Book {t.name} <ChevronRight size={13} />
                      </Link>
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
