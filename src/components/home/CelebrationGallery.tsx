import { useRef, useEffect, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { Camera, ChevronLeft, ChevronRight } from 'lucide-react'

const ITEMS = [
  { id: '1',  label: '1st Birthday',        img: '/Images/gallery/gallery-1st-birthday-mom.webp' },
  { id: '2',  label: 'Kids Day Out',         img: '/Images/gallery/gallery-kids-day-out.webp' },
  { id: '3',  label: 'Birthday Bash',        img: '/Images/gallery/gallery-birthday-bash.webp' },
  { id: '4',  label: 'Birthday Celebration', img: '/Images/gallery/gallery-birthday-boys.webp' },
  { id: '5',  label: '2nd Birthday',         img: '/Images/gallery/gallery-2nd-birthday.webp' },
  { id: '6',  label: 'Birthday Cake',        img: '/Images/gallery/gallery-birthday-cake.webp' },
  { id: '7',  label: 'Half Saree Ceremony',  img: '/Images/gallery/gallery-half-saree-dance.webp' },
  { id: '8',  label: 'Half Saree',           img: '/Images/gallery/gallery-half-saree.webp' },
  { id: '9',  label: '5th Birthday',         img: '/Images/gallery/gallery-5th-birthday.webp' },
  { id: '10', label: 'Family Gathering',     img: '/Images/gallery/gallery-family-gathering.webp' },
  { id: '11', label: 'Bride to Be',          img: '/Images/gallery/gallery-bride-to-be.webp' },
  { id: '12', label: 'Family Celebration',   img: '/Images/gallery/gallery-family-celebration.webp' },
  { id: '13', label: 'Birthday Celebration', img: '/Images/gallery/gallery-celebration-13.webp' },
  { id: '14', label: 'Special Moment',       img: '/Images/gallery/gallery-celebration-14.webp' },
]

const CARD_W = 200   // px — card width
const GAP    = 12    // px — gap between cards

export function CelebrationGallery() {
  const sectionRef = useRef(null)
  const stripRef   = useRef<HTMLDivElement>(null)
  const inView     = useInView(sectionRef, { once: true, margin: '0px 0px 18% 0px' })
  const [current, setCurrent]   = useState(0)
  const pausedRef = useRef(false)

  const total = ITEMS.length

  function scrollTo(idx: number) {
    const el = stripRef.current
    if (!el) return
    const clamped = Math.max(0, Math.min(idx, total - 1))
    setCurrent(clamped)
    el.scrollTo({ left: clamped * (CARD_W + GAP), behavior: 'smooth' })
  }

  // Auto-advance every 2.5 s
  useEffect(() => {
    if (!inView) return
    const id = setInterval(() => {
      if (!pausedRef.current) {
        setCurrent(c => {
          const next = (c + 1) % total
          stripRef.current?.scrollTo({ left: next * (CARD_W + GAP), behavior: 'smooth' })
          return next
        })
      }
    }, 2500)
    return () => clearInterval(id)
  }, [inView, total])

  return (
    <section ref={sectionRef} className="relative overflow-hidden py-10 md:py-14">
      {/* unique backdrop: camera-flash glints (four-point sparkles) over a soft pool of light; every shape sits well inside the section, so nothing is ever cut */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" style={{ background: 'radial-gradient(ellipse 40% 36% at 50% 52%, rgba(245,199,106,0.10) 0%, transparent 100%)' }} />
      <svg aria-hidden="true" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 z-0 h-full w-full" style={{ maskImage: 'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)', maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }}>
        <g fill="#FFE3A0">
          <path d="M0 -14.4 Q0 0 14.4 0 Q0 0 0 14.4 Q0 0 -14.4 0 Q0 0 0 -14.4Z" transform="translate(70 66)" opacity="0.55" />
          <path d="M0 -9.600000000000001 Q0 0 9.600000000000001 0 Q0 0 0 9.600000000000001 Q0 0 -9.600000000000001 0 Q0 0 0 -9.600000000000001Z" transform="translate(150 222)" opacity="0.4" />
          <path d="M0 -11.200000000000001 Q0 0 11.200000000000001 0 Q0 0 0 11.200000000000001 Q0 0 -11.200000000000001 0 Q0 0 0 -11.200000000000001Z" transform="translate(270 36)" opacity="0.45" />
          <path d="M0 -16 Q0 0 16 0 Q0 0 0 16 Q0 0 -16 0 Q0 0 0 -16Z" transform="translate(380 252)" opacity="0.5" />
          <path d="M0 -9.600000000000001 Q0 0 9.600000000000001 0 Q0 0 0 9.600000000000001 Q0 0 -9.600000000000001 0 Q0 0 0 -9.600000000000001Z" transform="translate(490 54)" opacity="0.4" />
          <path d="M0 -12.8 Q0 0 12.8 0 Q0 0 0 12.8 Q0 0 -12.8 0 Q0 0 0 -12.8Z" transform="translate(580 240)" opacity="0.45" />
          <path d="M0 -16 Q0 0 16 0 Q0 0 0 16 Q0 0 -16 0 Q0 0 0 -16Z" transform="translate(680 30)" opacity="0.55" />
          <path d="M0 -11.200000000000001 Q0 0 11.200000000000001 0 Q0 0 0 11.200000000000001 Q0 0 -11.200000000000001 0 Q0 0 0 -11.200000000000001Z" transform="translate(780 228)" opacity="0.4" />
          <path d="M0 -14.4 Q0 0 14.4 0 Q0 0 0 14.4 Q0 0 -14.4 0 Q0 0 0 -14.4Z" transform="translate(880 72)" opacity="0.5" />
          <path d="M0 -9.600000000000001 Q0 0 9.600000000000001 0 Q0 0 0 9.600000000000001 Q0 0 -9.600000000000001 0 Q0 0 0 -9.600000000000001Z" transform="translate(940 210)" opacity="0.4" />
        </g>
      </svg>
      <div className="relative max-w-7xl mx-auto px-4 md:px-6">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.35 }}
          className="flex items-center gap-2 mb-6"
        >
          <Camera size={14} className="text-[#d4a94a]" />
          <p className="font-cursive text-xl text-[#c9933a]">Real Moments, Real Memories</p>
          <span className="h-px flex-1 max-w-[40px] bg-[#d4a94a]/40" />
          <span className="text-[10px] font-black uppercase tracking-widest text-white/60">Recent Celebrations</span>
        </motion.div>

        {/* Strip + arrow buttons */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="relative"
          onMouseEnter={() => { pausedRef.current = true }}
          onMouseLeave={() => { pausedRef.current = false }}
        >
          {/* Left arrow */}
          <button
            type="button"
            onClick={() => scrollTo(current - 1)}
            disabled={current === 0}
            aria-label="Previous"
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-[0_6px_20px_rgba(42,14,79,0.18)] ring-1 ring-[#f0e6cc] transition-all hover:scale-110 disabled:opacity-30"
          >
            <ChevronLeft size={16} className="text-[#3d0a24]" />
          </button>

          {/* Right arrow */}
          <button
            type="button"
            onClick={() => scrollTo(current + 1)}
            disabled={current === total - 1}
            aria-label="Next"
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-[0_6px_20px_rgba(42,14,79,0.18)] ring-1 ring-[#f0e6cc] transition-all hover:scale-110 disabled:opacity-30"
          >
            <ChevronRight size={16} className="text-[#3d0a24]" />
          </button>

          {/* Scrollable strip */}
          <div
            ref={stripRef}
            className="flex gap-3 overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden pb-1"
            style={{
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)',
              maskImage: 'linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)',
            }}
          >
            {ITEMS.map((item) => (
              <div
                key={item.id}
                className="group relative shrink-0 overflow-hidden rounded-2xl"
                style={{ width: CARD_W, height: 140 }}
              >
                <img
                  src={item.img}
                  alt={item.label}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <p className="absolute bottom-2.5 left-3 right-3 text-[11px] font-bold text-white truncate">{item.label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Dot indicators */}
        <div className="flex justify-center items-center gap-1.5 mt-4">
          {ITEMS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => scrollTo(i)}
              aria-label={`Go to ${ITEMS[i].label}`}
              className="transition-all duration-300 rounded-full"
              style={{
                width: i === current ? 20 : 7,
                height: 7,
                background: i === current
                  ? 'linear-gradient(90deg,#c9a84c,#eed98a)'
                  : 'rgba(201,168,76,0.3)',
                boxShadow: i === current ? '0 0 6px rgba(201,168,76,0.5)' : 'none',
              }}
            />
          ))}
        </div>

      </div>
    </section>
  )
}
