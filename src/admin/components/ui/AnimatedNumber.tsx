import { useEffect, useRef, useState } from 'react'

const NUMBER = /\d[\d,]*(?:\.\d+)?/

/**
 * Pages whose numbers have already counted up once this session. Coming back to one (Back button, menu)
 * shows the numbers at once: the count-up is for the first look only. A page counts as seen a little
 * after its numbers have finished, so every number of the first visit still animates together.
 */
const seenPages = new Set<string>()

/** Shows `value` with its first number counting up (from 0 on first show, from the old number on change). */
export function AnimatedNumber({ value, duration = 800, className }: { value: string | number; duration?: number; className?: string }) {
  const text = String(value)
  const match = NUMBER.exec(text)
  const target = match ? Number(match[0].replace(/,/g, '')) : NaN
  const decimals = match?.[0].split('.')[1]?.length ?? 0
  const page = typeof window === 'undefined' ? '' : window.location.pathname
  const seenBefore = useRef(seenPages.has(page)).current
  const [shown, setShown] = useState(seenBefore && !Number.isNaN(target) ? target : 0)
  const from = useRef(seenBefore && !Number.isNaN(target) ? target : 0)

  useEffect(() => {
    if (Number.isNaN(target)) return
    const timer = window.setTimeout(() => seenPages.add(page), duration + 600)
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(target); from.current = target; return () => window.clearTimeout(timer) }
    const start = from.current
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      const v = start + (target - start) * eased
      setShown(v)
      from.current = v
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.clearTimeout(timer) }
  }, [target, duration, page])

  if (!match || Number.isNaN(target)) return <span className={className}>{text}</span>
  const current = shown.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return (
    <span className={className}>
      {text.slice(0, match.index)}<span className="tabular-nums">{current}</span>{text.slice(match.index + match[0].length)}
    </span>
  )
}
