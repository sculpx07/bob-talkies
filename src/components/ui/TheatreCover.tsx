import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils/cn'

/** Seconds between the two covers on phones and tablets (no hover there). */
const SWAP_MS = 4000

/** True on devices that cannot hover (phones, tablets). */
function useNoHover() {
  const [noHover, setNoHover] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(hover: none)')
    const on = () => setNoHover(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return noHover
}

/**
 * A theatre's two cover photos (its first two photos, Admin → Theatres → Photos), stacked:
 * cover 1 shows, cover 2 fades in while the card (an ancestor with the `group` class) is
 * hovered; on touch screens they fade back and forth by themselves. With one photo it is a
 * plain picture. Both pictures fill the nearest positioned ancestor.
 */
export function TheatreCover({ images, alt, className, loading = 'lazy' }: {
  images: string[]
  alt: string
  /** classes of both pictures, e.g. the hover zoom */
  className?: string
  loading?: 'lazy' | 'eager'
}) {
  const [first, second] = images
  const noHover = useNoHover()
  const [showSecond, setShowSecond] = useState(false)
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (!second || !noHover || reduceMotion) return
    const t = window.setInterval(() => setShowSecond((s) => !s), SWAP_MS)
    return () => window.clearInterval(t)
  }, [second, noHover, reduceMotion])

  if (!first) return null
  const base = 'absolute inset-0 h-full w-full object-cover'
  if (!second) return <img src={first} alt={alt} loading={loading} className={cn(base, className)} />

  return (
    <>
      <img
        src={first}
        alt={alt}
        loading={loading}
        className={cn(base, 'transition-opacity duration-700', noHover ? (showSecond ? 'opacity-0' : 'opacity-100') : 'group-hover:opacity-0', className)}
      />
      <img
        src={second}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className={cn(base, 'transition-opacity duration-700', noHover ? (showSecond ? 'opacity-100' : 'opacity-0') : 'opacity-0 group-hover:opacity-100', className)}
      />
    </>
  )
}
