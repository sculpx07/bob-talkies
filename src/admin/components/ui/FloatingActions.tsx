import { useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/admin/lib/utils/cn'

/**
 * Form action pill (Cancel / Save). Hidden while the page sits at the top; once the user scrolls it
 * glides up from the bottom, and slides away again when they return to the top. While the end of the
 * form is off-screen it stays stuck to the bottom of the window; it rests below the form's last card.
 */
export function FloatingActions({ children, className }: { children: ReactNode; className?: string }) {
  const calm = useReducedMotion()
  const [shown, setShown] = useState(false)

  useEffect(() => {
    // a page too short to scroll would never reveal the buttons, so show them then too
    const onScroll = () => setShown(window.scrollY > 40 || document.documentElement.scrollHeight <= window.innerHeight + 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    const timer = window.setInterval(onScroll, 500) // the form can grow after it loads
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.clearInterval(timer)
    }
  }, [])

  return (
    <motion.div
      initial={false}
      animate={shown ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: calm ? 0 : 28, scale: calm ? 1 : 0.96 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      style={{ pointerEvents: shown ? 'auto' : 'none' }}
      aria-hidden={!shown}
      className={cn(
        'sticky bottom-4 z-10 ml-auto mt-6 flex w-fit items-center justify-end gap-2 rounded-full bg-white/95 p-2 shadow-[0_18px_40px_-12px_rgba(20,19,24,0.35)] ring-1 ring-zinc-200/70 backdrop-blur dark:bg-[#12172a]/95 dark:shadow-none dark:ring-white/10 [&_button]:h-11 [&_button]:rounded-full [&_button]:px-6 [&_button]:font-semibold [&_button:not(.bg-violet-600)]:border-0',
        className,
      )}
    >
      {children}
    </motion.div>
  )
}
