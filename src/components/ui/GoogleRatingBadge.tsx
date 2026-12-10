import { Star } from 'lucide-react'
import { useSiteConfig } from '@/features/site/api'
import { cn } from '@/lib/utils/cn'

/** Google's "G", in its four colours. */
export function GoogleG({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

/**
 * "4.9 ★★★★★ 847 Google reviews" from Admin → Settings → Reviews. Opens the Google reviews when a
 * link is set there. Shows nothing until the settings load.
 */
export function GoogleRatingBadge({ className, compact }: { className?: string; compact?: boolean }) {
  const { data } = useSiteConfig()
  const r = data?.reviews
  if (!r || !r.googleRating) return null

  const content = (
    <>
      <GoogleG size={compact ? 14 : 18} />
      <span className="font-bold text-white">{r.googleRating.toFixed(1)}</span>
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={compact ? 11 : 13} className={i <= Math.round(r.googleRating) ? 'fill-[#FBBC05] text-[#FBBC05]' : 'text-white/30'} />
        ))}
      </span>
      {r.googleReviewCount > 0 && <span className="text-white/75">{r.googleReviewCount.toLocaleString('en-IN')} Google reviews</span>}
    </>
  )
  const classes = cn(
    'inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-sm',
    compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
    className,
  )
  const label = `Rated ${r.googleRating.toFixed(1)} out of 5 from ${r.googleReviewCount} Google reviews`

  return r.googleReviewsUrl ? (
    <a href={r.googleReviewsUrl} target="_blank" rel="noopener noreferrer" aria-label={label} className={cn(classes, 'transition-colors hover:bg-white/20')}>
      {content}
    </a>
  ) : (
    <span role="img" aria-label={label} className={classes}>{content}</span>
  )
}
