import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, X } from 'lucide-react'
import { PROMO_STRIP_HEIGHT, dismissPromo, usePromoStrip } from '@/features/site/promo'
import { trackEvent, trackOfferCodeView } from '@/features/tracking/events'

/** Offer strip across the top of the page (Admin → Settings → Website). Sits above the fixed header. */
export function PromoStrip() {
  const promo = usePromoStrip()
  const [copied, setCopied] = useState(false)
  const code = promo?.couponCode
  useEffect(() => {
    if (code) trackOfferCodeView(code, 'promo_strip')
  }, [code])
  if (!promo) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(promo.couponCode)
      trackEvent('copy_offer_code', { code: promo.couponCode, source: 'promo_strip' })
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked: the code is still on screen */ }
  }

  const text = <span className="truncate">{promo.text}</span>
  return (
    <div
      role="region"
      aria-label="Current offer"
      className="relative z-50 flex items-center justify-center gap-2 bg-[linear-gradient(90deg,#5c1535,#8b1a3a_50%,#5c1535)] px-10 text-xs font-semibold text-white sm:text-sm"
      style={{ height: PROMO_STRIP_HEIGHT }}
    >
      {promo.link.startsWith('/') ? (
        <Link to={promo.link} className="min-w-0 truncate hover:underline">{text}</Link>
      ) : promo.link ? (
        <a href={promo.link} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate hover:underline">{text}</a>
      ) : text}
      {promo.couponCode && (
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[#f5d7a1]/70 px-2 py-0.5 font-black tracking-wide text-[#f5d7a1] hover:bg-white/10"
          aria-label={`Copy coupon code ${promo.couponCode}`}
        >
          {promo.couponCode} {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      )}
      <button
        type="button"
        onClick={() => dismissPromo(promo.text)}
        aria-label="Close offer"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
      >
        <X size={14} />
      </button>
    </div>
  )
}
