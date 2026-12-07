import { useState } from 'react'
import { motion } from 'framer-motion'
import { AlbumViewer } from '@/components/ui/AlbumViewer'
import { Seo } from '@/components/seo/Seo'
import { PageShell, SectionHeader } from '@/components/layout/PageShell'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useGalleryPhotos } from '@/features/catalog/api'
import type { GalleryPhoto } from '@/schemas/content'
import { cn } from '@/lib/utils/cn'

// The diamond mosaic: columns of 1 | 2 | 3 | 2 | 1 squares (9 photos)
const PYRAMID = [1, 2, 3, 2, 1]
const TILE_COUNT = 9

/** The page's tabs, in order (bob-admin constants/content.js GALLERY_CATEGORIES). A tab without photos is left out. */
const CATEGORIES = ['Birthday', 'Anniversary', 'Couple', 'Proposal', 'Friends', 'Family', 'Decoration', 'Cake Cutting']

const EASE = [0.22, 1, 0.36, 1] as const

/** Bundled Birthday photos (public/Images/Birthday), shown first in the Birthday tab. */
const BIRTHDAY_FILES = ['1.webp', '2.jpg', '3.webp', '4.webp', '5.jpg', '6.jpg', '7.jpg', '8.jpg', '9.webp']
const BIRTHDAY_PHOTOS: GalleryPhoto[] = BIRTHDAY_FILES.map((file, i) => ({
  id: `local-birthday-${i + 1}`,
  src: `/Images/Birthday/${file}`,
  alt: `Birthday celebration at BOB Talkies ${i + 1}`,
  category: 'Birthday',
}))

/** "All" takes one photo from every tab in turn, as many as the mosaic holds. */
function mixOfTabs(byTab: GalleryPhoto[][]): GalleryPhoto[] {
  const out: GalleryPhoto[] = []
  for (let round = 0; out.length < TILE_COUNT && byTab.some((list) => list.length > round); round++) {
    for (const list of byTab) if (list[round] && out.length < TILE_COUNT) out.push(list[round])
  }
  return out
}

function Tile({ photo, onOpen, delay }: { photo: GalleryPhoto; onOpen: () => void; delay: number }) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 36, scale: 0.92 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      whileHover={{ y: -6, scale: 1.04 }}
      className="group relative aspect-square w-full overflow-hidden rounded-xl shadow-[0_10px_26px_rgba(0,0,0,0.35)] focus-visible:outline-2 focus-visible:outline-[#c0125a] md:rounded-2xl"
      onClick={onOpen}
      aria-label={`View ${photo.alt}`}
    >
      <img
        src={photo.src}
        alt={photo.alt}
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        loading="lazy"
      />
    </motion.button>
  )
}

/** Photos from Admin → Website content → Gallery, by tab. */
export default function GalleryPage() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [albumIndex, setAlbumIndex] = useState<number | null>(null)
  const { data: photos = [], isLoading, isError, refetch } = useGalleryPhotos()

  const byTab = CATEGORIES.map((c) => {
    // the Birthday tab shows only the bundled photos (admin-added Birthday photos are not shown)
    if (c === 'Birthday') return BIRTHDAY_PHOTOS
    return photos.filter((p) => p.category === c)
  })
  const tabs = ['All', ...CATEGORIES.filter((_, i) => byTab[i].length > 0)]
  const tab = tabs.includes(activeCategory) ? activeCategory : 'All'
  const shown = tab === 'All' ? mixOfTabs(byTab) : byTab[CATEGORIES.indexOf(tab)]

  // a full mosaic when there are enough photos; the rest (or all, when fewer) in a plain grid
  const mosaic = shown.length >= TILE_COUNT ? shown.slice(0, TILE_COUNT) : []
  const extra = shown.slice(mosaic.length)

  return (
    <div
      className="relative"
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
      {/* unique backdrop: two film-strip rails down the sides of the gallery; fully inside the page and faded at the top and bottom, so nothing is cut */}
      <style>{`
        @keyframes gl-up { from { background-position-y: 0; } to { background-position-y: -34px; } }
        @keyframes gl-down { from { background-position-y: 0; } to { background-position-y: 34px; } }
        @media (prefers-reduced-motion: reduce) { [style*="gl-up"], [style*="gl-down"] { animation: none !important; } }
      `}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-24 z-0 h-[820px] hidden md:block" style={{ maskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)' }}>
        <div className="absolute left-3 inset-y-0 w-9 md:left-8 md:w-12" style={{ backgroundImage: 'linear-gradient(to bottom, rgba(245,199,106,0.30) 0 16px, transparent 16px 34px)', backgroundSize: '12px 34px', backgroundRepeat: 'repeat-y', backgroundPositionX: 'center', animation: 'gl-up 3s linear infinite', borderLeft: '1px solid rgba(245,199,106,0.16)', borderRight: '1px solid rgba(245,199,106,0.16)' }} />
        <div className="absolute right-3 inset-y-0 w-9 md:right-8 md:w-12" style={{ backgroundImage: 'linear-gradient(to bottom, rgba(245,199,106,0.30) 0 16px, transparent 16px 34px)', backgroundSize: '12px 34px', backgroundRepeat: 'repeat-y', backgroundPositionX: 'center', animation: 'gl-down 3s linear infinite', borderLeft: '1px solid rgba(245,199,106,0.16)', borderRight: '1px solid rgba(245,199,106,0.16)' }} />
      </div>
      <Seo
        title="Gallery | BOB Talkies Private Theatre"
        description="See photos and videos from real celebrations at BOB Talkies — birthdays, anniversaries, proposals and more."
        canonical="/gallery"
      />
      <PageShell>
        <SectionHeader
          eyebrow="Sweet Memories"
          eyebrowClassName="font-cursive normal-case tracking-normal text-3xl md:text-4xl font-semibold text-[#F5C76A]"
          title="Our Captured Moments at BOB Talkies"
          titleClassName="text-3xl md:text-5xl font-semibold !text-white"
          centered
        />

        {/* Category tabs */}
        {tabs.length > 1 && (
          <div className="mb-10 flex justify-center">
            <div
              role="tablist"
              aria-label="Gallery categories"
              className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/10 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.3)] backdrop-blur [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {tabs.map((cat) => {
                const active = tab === cat
                return (
                  <button
                    key={cat}
                    role="tab"
                    aria-selected={active}
                    onClick={() => { setActiveCategory(cat); setAlbumIndex(null) }}
                    className={cn(
                      'whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-300',
                      active
                        ? 'bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] text-white shadow-[0_8px_20px_rgba(107,35,152,0.35)]'
                        : 'text-white/85 hover:bg-white/10',
                    )}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {isLoading ? (
          <div aria-busy="true" aria-label="Loading photos" className="mx-auto grid max-w-[1320px] grid-cols-3 gap-1.5 md:gap-3">
            {Array.from({ length: TILE_COUNT }, (_, i) => <Skeleton key={i} className="aspect-square w-full !rounded-xl md:!rounded-2xl" />)}
          </div>
        ) : isError ? (
          <ErrorState title="Could not load the photos" description="Please try again in a moment." retry={() => refetch()} />
        ) : shown.length === 0 ? (
          <EmptyState title="Photos coming soon" description="We're adding pictures from recent celebrations." />
        ) : (
          <>
            {/* Same diamond mosaic for every menu: every photo shown once */}
            {mosaic.length > 0 && (() => {
              let slot = 0
              return (
                <div
                  key={tab}
                  className="mx-auto grid max-w-[1320px] items-center gap-1.5 md:gap-3"
                  style={{ gridTemplateColumns: `repeat(${PYRAMID.length}, minmax(0, 1fr))` }}
                >
                  {PYRAMID.map((size, ci) => (
                    <div key={ci} className="flex flex-col gap-1.5 md:gap-3">
                      {Array.from({ length: size }, (_, k) => {
                        const i = slot++
                        return <Tile key={`${tab}-${mosaic[i].id}`} photo={mosaic[i]} onOpen={() => setAlbumIndex(i)} delay={ci * 0.1 + k * 0.06} />
                      })}
                    </div>
                  ))}
                </div>
              )
            })()}

            {/* more photos than the mosaic holds (or fewer than fill it) */}
            {extra.length > 0 && (
              <div key={`${tab}-extra`} className={cn('mx-auto grid max-w-[1320px] grid-cols-3 gap-1.5 md:grid-cols-4 md:gap-3', mosaic.length > 0 && 'mt-1.5 md:mt-3')}>
                {extra.map((photo, k) => (
                  <Tile key={`${tab}-${photo.id}`} photo={photo} onOpen={() => setAlbumIndex(mosaic.length + k)} delay={(k % 4) * 0.06} />
                ))}
              </div>
            )}
          </>
        )}

        {/* Album viewer */}
        <AlbumViewer photos={shown} index={albumIndex} onClose={() => setAlbumIndex(null)} onChange={setAlbumIndex} />
      </PageShell>
    </div>
  )
}
