import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Gift, Popcorn } from 'lucide-react'
import { useAddons, useFoodMenu } from '@/features/catalog/api'
import { CATEGORY_LABEL } from '@/content/experienceServices'
import { formatINR } from '@/lib/utils/currency'

interface Tile {
  key: string
  title: string
  category: string
  fromPaise: number
  image?: string
  /** picked in the admin panel ("Show on home page") */
  picked: boolean
}

/** The picked cards; all of them while none is picked, so the strip is never empty. */
function forHome(tiles: Tile[]): Tile[] {
  const picked = tiles.filter((t) => t.picked)
  return picked.length ? picked : tiles
}

const TABS = {
  addons: { label: 'Add-ons', icon: Gift, line: 'Cakes, decor and surprises, ready before you walk in.' },
  food: { label: 'In-house Food', icon: Popcorn, line: 'Made in our kitchen, served at your celebration.' },
} as const

type TabKey = keyof typeof TABS

/** how long each side stays before the other takes its turn */
const SWITCH_MS = 10_000
/** time for one card to pass */
const SECONDS_PER_CARD = 3.5
/** a short list is repeated up to this many cards, so the strip is never half empty */
const MIN_CARDS = 8

/** The add-ons and food picked for the home page as a moving strip, styled as a cinema concession counter. Hidden when both are empty. */
export function ConcessionBanner() {
  const reduce = useReducedMotion()
  const { data: addons = [] } = useAddons()
  const { data: menu = [] } = useFoodMenu()
  const [wanted, setWanted] = useState<TabKey>('addons')
  const [paused, setPaused] = useState(false)

  // cakes are listed once per size: one card per cake, at its lowest price
  const addonTiles = new Map<string, Tile>()
  for (const a of addons) {
    if (!a.isAvailable || a.isOutOfStock) continue
    const title = a.cakeName ?? a.name
    const key = `${a.category}:${title}`
    const seen = addonTiles.get(key)
    addonTiles.set(key, {
      key,
      title,
      category: CATEGORY_LABEL[a.category] ?? a.category,
      fromPaise: Math.min(a.pricePaise, seen?.fromPaise ?? a.pricePaise),
      image: seen?.image ?? a.image,
      picked: Boolean(a.showOnHome || seen?.picked),
    })
  }

  const tiles: Record<TabKey, Tile[]> = {
    addons: forHome([...addonTiles.values()]),
    food: forHome(menu.flatMap((c) =>
      c.items.flatMap((i) => {
        const prices = i.options.filter((o) => !o.isOutOfStock).map((o) => o.pricePaise)
        return prices.length ? [{ key: i.id, title: i.name, category: c.name, fromPaise: Math.min(...prices), image: i.image, picked: Boolean(i.showOnHome) }] : []
      }),
    )),
  }

  const available = (Object.keys(TABS) as TabKey[]).filter((k) => tiles[k].length > 0)
  const tab = available.includes(wanted) ? wanted : available[0]

  // the two sides keep taking turns; choosing one restarts its turn
  const rotating = !paused && !reduce && available.length > 1
  useEffect(() => {
    if (!rotating) return
    const timer = setTimeout(() => setWanted(tab === 'addons' ? 'food' : 'addons'), SWITCH_MS)
    return () => clearTimeout(timer)
  }, [rotating, tab])

  if (!tab) return null

  const Icon = TABS[tab].icon

  return (
    <section className="px-4 py-8 md:px-6 md:py-12" aria-labelledby="concession-heading">
      <div
        className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-[#F5C76A]/50 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.45),0_0_34px_rgba(245,199,106,0.18)] sm:p-8"
        style={{ background: 'linear-gradient(120deg, #3b002a 0%, #87004f 52%, #3a0e72 100%)' }}
        // a mouse resting on the banner holds it still; a tap on a phone does not
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
      >
        <style>{`@keyframes concessionSlide { to { transform: translateX(-50%); } }`}</style>
        {/* marquee bulbs */}
        <div className="pointer-events-none absolute inset-x-6 top-2 flex justify-between" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <motion.span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-[#f5d7a1] shadow-[0_0_8px_#f5c76a]"
              animate={reduce ? undefined : { opacity: [0.25, 1, 0.25] }}
              transition={{ duration: 1.6, repeat: Infinity, delay: (i % 2) * 0.8 }}
            />
          ))}
        </div>

        <div className="grid items-center gap-6 pt-3 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#f5d7a1]">The BOB Counter</p>
            <h2 id="concession-heading" className="mt-2 font-display text-3xl font-black leading-tight text-white md:text-4xl">
              Make it a <span className="text-[#F5C76A]">full show</span>
            </h2>

            <div className="mt-4 inline-flex rounded-full bg-black/25 p-1 ring-1 ring-white/15">
              {available.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tab === k}
                  onClick={() => setWanted(k)}
                  className={`relative rounded-full px-4 py-2 text-sm font-bold transition-colors ${tab === k ? '!text-[#3d0a24]' : 'text-white/80 hover:text-white'}`}
                >
                  {tab === k && (
                    <motion.span layoutId="concession-pill" className="absolute inset-0 rounded-full bg-[linear-gradient(135deg,#f5d7a1,#c9933a)]" />
                  )}
                  <span className="relative">{TABS[k].label}</span>
                </button>
              ))}
            </div>

            <p className="mt-4 flex items-start gap-2 text-sm text-white/85">
              <Icon size={17} className="mt-0.5 shrink-0 text-[#F5C76A]" aria-hidden="true" />
              {TABS[tab].line}
            </p>
            <Link
              to="/book"
              className="group mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold !text-[#3d0a24] transition-transform hover:-translate-y-0.5"
            >
              Book &amp; add yours <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* both strips stay in place, so each carries on from where it stopped on its next turn */}
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)]">
            {available.map((k) => {
              const CardIcon = TABS[k].icon
              const list = tiles[k]
              const lap = Array.from({ length: reduce ? 1 : Math.ceil(MIN_CARDS / list.length) }, () => list).flat()
              const cards = reduce ? lap : [...lap, ...lap]
              return (
                <div
                  key={k}
                  className={`[grid-area:1/1] transition-all duration-700 ${tab === k ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-4 opacity-0'} ${reduce ? 'overflow-x-auto' : 'overflow-hidden'}`}
                  style={reduce ? undefined : {
                    WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)',
                    maskImage: 'linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)',
                  }}
                >
                  <ul
                    className="flex w-max py-1"
                    style={reduce ? undefined : {
                      animation: `concessionSlide ${lap.length * SECONDS_PER_CARD}s linear infinite`,
                      animationPlayState: tab === k && !paused ? 'running' : 'paused',
                    }}
                  >
                    {cards.map((tile, n) => (
                      <li
                        key={`${tile.key}-${n}`}
                        aria-hidden={n >= list.length || undefined}
                        className="mr-3 flex w-40 shrink-0 flex-col overflow-hidden rounded-2xl bg-white sm:w-48"
                      >
                        <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#fce8f0]">
                          {tile.image
                            ? <img src={tile.image} alt="" className="h-full w-full object-cover" />
                            : <CardIcon size={34} className="text-[#a81a3a]" aria-hidden="true" />}
                        </div>
                        {/* tear line, like a ticket stub */}
                        <div className="flex flex-1 flex-col border-t-2 border-dashed border-[#e9c9d6] p-3">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#9a6575]">{tile.category}</p>
                          <p className="mt-0.5 line-clamp-2 font-display text-sm font-bold leading-tight text-[#3d0a24]">{tile.title}</p>
                          <p className="mt-auto pt-2 text-xs font-black text-[#8b1a3a]">from {formatINR(tile.fromPaise)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
