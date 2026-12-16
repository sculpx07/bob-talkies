import { cn } from '@/lib/utils/cn'
import type { Slot } from '../hooks/useAvailability'

/* Display only, for the Vibe Hall's slot pickers: each slot's length and which length suits whom. */

/** "(3-hour slot)": the backend's duration, else worked out from the times (an end past midnight wraps). */
export function slotDurationText({ start, end, durationMinutes }: Slot): string {
  const toMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number)
    return h * 60 + m
  }
  const minutes = durationMinutes ?? (toMinutes(end) - toMinutes(start) + 1440) % 1440
  return `(${Number((minutes / 60).toFixed(1))}-hour slot)`
}

/** `dark`: for the pages where the slots sit on a dark background. */
export function VibeSlotInfo({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <section
      aria-label="Slot Information"
      className={cn(
        'rounded-xl border px-3 py-2.5 text-xs leading-relaxed',
        dark ? 'border-[#d9126a]/40 bg-[#d9126a]/10 text-white/80' : 'border-[#d9c4e3] bg-[#f3ecf8] text-[#5b2535]',
        className,
      )}
    >
      <p className={cn('font-bold', dark ? 'text-white' : 'text-[#8b1a3a]')}>Slot Information</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-4">
        <li>3-hour slots are suitable for small gatherings and celebrations.</li>
        <li>4-hour slots are recommended for large gatherings and events that include dining.</li>
      </ul>
    </section>
  )
}
