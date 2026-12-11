import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { occasionPath } from '@/features/catalog/api'
import { useHomeSections } from '@/features/home/api'
import type { HomeSections, PickerItem } from '@/schemas/homeSections'
import { useOccasionServices } from './OccasionServices'
import { cn } from '@/lib/utils/cn'

/** Where each card sits in the grid (by position, up to 4) and how many service chips it shows. */
const SLOTS = [
  { span: 'lg:col-span-5 lg:row-span-2', chips: 4 },
  { span: 'lg:col-span-7', chips: 4 },
  { span: 'lg:col-span-4', chips: 2 },
  { span: 'lg:col-span-3', chips: 0 },
] as const

function Card({ item, index }: { item: PickerItem; index: number }) {
  const { groups } = useOccasionServices(item.slug)
  const slot = SLOTS[index] ?? SLOTS[SLOTS.length - 1]
  const big = index === 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px 15% 0px' }}
      transition={{ duration: 0.7, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      className={cn('min-h-[280px]', slot.span)}
    >
      <Link
        to={occasionPath({ kind: 'entertainment', slug: item.slug })}
        aria-label={`${item.label}: Explore Experience`}
        className="group relative flex h-full min-h-[280px] flex-col justify-between overflow-hidden rounded-[2rem] bg-[#1b0b3a] p-5 text-white shadow-[0_18px_44px_rgba(50,16,95,0.22)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_28px_60px_rgba(107,35,152,0.38)]"
      >
        {item.img && <img src={item.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-105" />}
        <span className="absolute inset-0 bg-gradient-to-t from-[#1b0b3a]/90 via-[#1b0b3a]/25 to-transparent" aria-hidden="true" />

        {/* top row */}
        <div className="relative flex items-start justify-between">
          <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold tracking-wider backdrop-blur-md ring-1 ring-white/30">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#5c1535] shadow-lg transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110">
            <ArrowUpRight size={18} />
          </span>
        </div>

        {/* glass caption */}
        <div className="relative rounded-2xl bg-white/12 p-4 backdrop-blur-md ring-1 ring-white/25">
          <h3 className={cn('font-display font-semibold leading-tight !text-white', big ? 'text-3xl' : 'text-2xl')}>{item.label}</h3>
          {item.desc && <p className={cn('mt-1 text-white/85', big ? 'text-base' : 'line-clamp-2 text-sm')}>{item.desc}</p>}
          {slot.chips > 0 && groups.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {groups.slice(0, slot.chips).map((g) => (
                <span key={g.key} className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">{g.label}</span>
              ))}
              {groups.length > slot.chips && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">+{groups.length - slot.chips}</span>}
            </div>
          )}
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.18em] text-[#f5d7a1]">Explore Experience</p>
        </div>
      </Link>
    </motion.div>
  )
}

/**
 * The home page's "Choose an experience" grid: the Entertainment items marked for it in
 * Admin → Website content (up to 4, in list order) and the headings from Home section text.
 * Hidden while it has no items.
 */
export function ExperiencePicker() {
  const section = useHomeSections().picker
  if (!section.enabled || section.items.length === 0) return null
  return <PickerGrid section={section} />
}

function PickerGrid({ section }: { section: HomeSections['picker'] }) {
  return (
    <section className="relative overflow-hidden py-16 md:py-24" aria-labelledby="experience-picker-heading">
      {/* unique backdrop: oversized outlined watermark word, faded at both ends */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 select-none whitespace-nowrap font-display text-[26vw] font-black uppercase leading-none tracking-tight md:top-2 md:text-[17vw]"
        style={{
          color: 'transparent',
          WebkitTextStroke: '1.5px rgba(245,199,106,0.16)',
          maskImage: 'linear-gradient(to bottom, black 0%, transparent 85%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 85%)',
        }}
      >
        Celebrate
      </span>
      <div className="relative mx-auto max-w-7xl px-4 md:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            {section.eyebrow && <p className="mb-2 font-cursive text-2xl text-[#c9933a]">{section.eyebrow}</p>}
            <h2 id="experience-picker-heading" className="font-display text-3xl font-medium leading-tight text-white md:text-5xl">
              {section.title}
              {section.titleHighlight && <> <span className="bg-gradient-to-r from-[#F5C76A] via-[#FFE3A0] to-[#E8A83E] bg-clip-text text-transparent">{section.titleHighlight}</span></>}
              {section.titleEnd && ` ${section.titleEnd}`}
            </h2>
          </div>
          {section.subtitle && <p className="max-w-xs text-white/80">{section.subtitle}</p>}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:auto-rows-[280px] lg:grid-cols-12 lg:gap-5">
          {section.items.map((item, i) => <Card key={item.slug} item={item} index={i} />)}
        </div>
      </div>
    </section>
  )
}
