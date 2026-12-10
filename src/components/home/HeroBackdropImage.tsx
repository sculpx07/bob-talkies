import { useState, useEffect } from 'react'
// imported (not in public/) so each build names it after its content: a changed frame is never
// hidden behind an old copy kept by the browser or the CDN
import heroFrame from '@/assets/hero-frame.webp'

const W = 1672
const H = 941

/* Event photos that cycle inside the transparent window of the wave PNG */
const SLIDES = [
  '/Images/hero/hero-1.jpg',
  '/Images/hero/hero-2.jpg',
  '/Images/hero/hero-3.jpg',
  '/Images/hero/hero-4.jpg',
  '/Images/hero/hero-5.jpg',
]

export function HeroBackdropImage() {
  const [current, setCurrent] = useState(0)
  const [prev, setPrev] = useState<number | null>(null)

  useEffect(() => {
    const id = setInterval(() => {
      setCurrent((i) => {
        const next = (i + 1) % SLIDES.length
        setPrev(i)
        return next
      })
    }, 3500)
    return () => clearInterval(id)
  }, [])

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        containerType: 'size',
        background: 'linear-gradient(180deg, #2a0430 0%, #3d0a43 55%, #430948 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 40%, transparent 100%)',
        maskImage: 'linear-gradient(to bottom, black 0%, black 40%, transparent 100%)',
      }}
      aria-hidden="true"
    >
      <style>{`
        .hero-frame {
          position: absolute; top: 0; left: 0; width: 100cqw;
          -webkit-mask-image: linear-gradient(to bottom, #000 72%, transparent 100%);
          mask-image: linear-gradient(to bottom, #000 72%, transparent 100%);
        }
        @media (min-width: 1200px) {
          .hero-frame {
            left: 50%; transform: translateX(-50%);
            width: max(100cqw, calc(100cqh * ${W} / ${H}));
            -webkit-mask-image: none; mask-image: none;
          }
        }

        /* Slideshow window — matches the transparent cutout in the PNG (upper-right zone) */
        .hero-slide-window {
          position: absolute;
          /* left edge of the transparent area ≈ 40% of image width */
          left: 40%;
          top: 0;
          /* fills the transparent area: 60% wide, 58% tall */
          width: 60%;
          height: 58%;
          overflow: hidden;
          /* soft vignette on all 4 edges so photos dissolve into the wave naturally */
          -webkit-mask-image:
            linear-gradient(to right,  transparent 0%,  black 10%, black 90%, transparent 100%),
            linear-gradient(to bottom, transparent 0%,  black 8%,  black 80%, transparent 100%);
          mask-image:
            linear-gradient(to right,  transparent 0%,  black 10%, black 90%, transparent 100%),
            linear-gradient(to bottom, transparent 0%,  black 8%,  black 80%, transparent 100%);
          -webkit-mask-composite: intersect;
          mask-composite: intersect;
        }

        .hero-slide-img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          opacity: 0;
          transform: scale(1.06);
          transition: opacity 1.1s ease-in-out, transform 3.5s ease-out;
        }
        .hero-slide-img.is-active {
          opacity: 1;
          transform: scale(1);
        }

        /* subtle colour overlay so images blend into the purple palette */
        .hero-slide-window::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(42,4,48,0.28) 0%, rgba(63,10,72,0.14) 60%, transparent 100%);
          pointer-events: none;
          z-index: 10;
        }
      `}</style>

      <div className="hero-frame" style={{ aspectRatio: `${W} / ${H}` }}>

        {/* ── Crossfading slideshow inside the transparent window ── */}
        <div className="hero-slide-window">
          {/* previous image stays fully visible underneath so there is never a dark gap */}
          {prev !== null && prev !== current && (
            <img key={`prev-${prev}`} src={SLIDES[prev]} alt="" draggable={false}
              className="hero-slide-img is-active" style={{ zIndex: 0 }} />
          )}
          {SLIDES.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              draggable={false}
              className={`hero-slide-img${i === current ? ' is-active' : ''}`}
              style={{ zIndex: 1 }}
            />
          ))}
        </div>

        {/* ── Wave PNG sits on top; its opaque areas mask the slideshow ── */}
        <img
          src={heroFrame}
          alt=""
          draggable={false}
          className="block h-full w-full select-none"
          style={{ position: 'relative', zIndex: 2 }}
        />
      </div>
    </div>
  )
}
