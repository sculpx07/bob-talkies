import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, Copy, Phone, Sparkles, Ticket } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api/client'
import { leadApi } from '@/features/leads/api'
import { TheatreField } from '@/features/leads/TheatreField'
import { useCallNumber, useWhatsappNumber } from '@/features/site/api'
import { getAttribution } from '@/features/tracking/attribution'
import { trackEvent, trackOfferCodeView, trackOutcome } from '@/features/tracking/events'
import { chooseVariant, rememberLanding, type LandingPageData } from '@/features/landing/landing'
import NotFoundPage from '@/pages/not-found/NotFoundPage'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

const GOLD = 'bg-[linear-gradient(135deg,#f5d7a1_0%,#e0a94a_55%,#c9933a_100%)] !text-[#3d0a24]'

/** A campaign landing page made in Admin → Campaigns (headline, picture, offer, button and form are all editable there). */
export default function LandingPage() {
  const { slug = '' } = useParams()
  const { toast } = useToast()
  const whatsappNumber = useWhatsappNumber()
  const call = useCallNumber()
  const formRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: '', mobile: '', theatreId: '', message: '' })
  const [formError, setFormError] = useState('')

  const { data: page, isLoading, error } = useQuery({
    queryKey: ['landing-page', slug],
    queryFn: () => api.get<LandingPageData>(`/landing-pages/${encodeURIComponent(slug)}`),
    staleTime: 5 * 60_000,
    retry: false,
  })

  // one version per visitor, kept across visits (A/B test)
  const variant = useMemo(() => (page ? chooseVariant(page) : null), [page])

  useEffect(() => {
    if (!page || !variant) return
    rememberLanding({ slug: page.slug, variant: variant.key })
    trackEvent('view_landing_page', { page: `/lp/${page.slug}`, landingPage: page.slug, variant: variant.key }, { occasion: page.occasion || undefined })
    if (variant.couponCode) trackOfferCodeView(variant.couponCode, 'landing_page')
  }, [page, variant])

  const { mutate: submit, isPending } = useMutation({
    mutationFn: () =>
      leadApi.submit({
        name: form.name.trim(),
        mobile: form.mobile,
        theatreId: form.theatreId || undefined,
        occasion: page?.occasion || undefined,
        message: form.message.trim().length >= 10 ? form.message.trim() : `Enquiry from the campaign page "${variant?.headline ?? slug}". ${form.message.trim()}`.trim(),
        consentWhatsapp: true,
        source: 'landing_page',
        attribution: getAttribution(),
        landing: page && variant ? { slug: page.slug, variant: variant.key } : undefined,
      }),
    onSuccess: (reply) => {
      setSent(true)
      if (!reply.leadId) return
      const details = { source: 'landing_page', landingPage: slug, variant: variant?.key }
      trackOutcome('submit_enquiry', reply.leadId, details)
      trackOutcome('request_callback', reply.leadId, details) // this form asks for a call back
    },
    onError: () => toast('error', 'Could not send', 'Please try again or message us on WhatsApp.'),
  })

  if (isLoading) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl space-y-5 px-4 pb-24 pt-28">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-72 w-full" rounded="lg" />
      </main>
    )
  }
  if (error || !page || !variant) return <NotFoundPage />

  const waLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi! I saw "${variant.headline}" and would like to know more.`)}`
  const ctaClass = `inline-flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-base font-bold shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition-transform hover:scale-[1.03] ${GOLD}`

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.name.trim().length < 2) return setFormError('Please enter your name.')
    if (!/^[6-9]\d{9}$/.test(form.mobile)) return setFormError('Please enter a valid 10-digit mobile number.')
    setFormError('')
    submit()
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(variant!.couponCode)
      trackEvent('copy_offer_code', { code: variant!.couponCode, source: 'landing_page' })
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* the code is on screen to type */ }
  }

  const cta =
    variant.ctaType === 'whatsapp' ? (
      <a href={waLink} target="_blank" rel="noopener noreferrer" className={ctaClass}><WhatsAppIcon size={18} aria-hidden="true" /> {variant.ctaLabel}</a>
    ) : variant.ctaType === 'call' ? (
      <a href={call.href} className={ctaClass}><Phone size={18} aria-hidden="true" /> {variant.ctaLabel}</a>
    ) : variant.ctaType === 'enquiry' && page.showEnquiryForm ? (
      <button type="button" className={ctaClass} onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>{variant.ctaLabel}</button>
    ) : (
      <Link to="/" state={{ highlightPlan: true }} className={ctaClass}><Ticket size={18} aria-hidden="true" /> {variant.ctaLabel}</Link>
    )

  return (
    <>
      <Seo title={page.seoTitle || variant.headline} description={page.seoDescription || variant.subheadline || variant.headline} canonical={`/lp/${page.slug}`} noindex />
      <main className="min-h-screen pb-24 pt-24 md:pt-28">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2 md:px-6">
          <div>
            {variant.offerText && (
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-[#f5d7a1] ring-1 ring-white/20">
                <Sparkles size={15} aria-hidden="true" /> {variant.offerText}
              </p>
            )}
            <h1 className="font-display text-4xl font-bold leading-tight text-white md:text-5xl">{variant.headline}</h1>
            {variant.subheadline && <p className="mt-4 text-lg leading-relaxed text-white/80">{variant.subheadline}</p>}
            {variant.bullets.length > 0 && (
              <ul className="mt-6 space-y-2.5">
                {variant.bullets.map((b) => (
                  <li key={b} className="flex gap-3 text-white/90">
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${GOLD}`}><Check size={12} strokeWidth={3} aria-hidden="true" /></span>
                    {b}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {cta}
              {variant.couponCode && (
                <button type="button" onClick={copyCode} className="inline-flex items-center gap-2 rounded-full border border-dashed border-[#f5d7a1]/70 px-5 py-3 font-mono text-sm font-bold tracking-wider text-[#f5d7a1] hover:bg-white/5" aria-label={`Copy coupon code ${variant.couponCode}`}>
                  {variant.couponCode} {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                </button>
              )}
            </div>
            {variant.couponCode && <p className="mt-2 text-xs text-white/60">{copied ? 'Code copied. Enter it at checkout.' : 'Use this code at checkout.'}</p>}
          </div>

          <div className="overflow-hidden rounded-[2rem] bg-white/5 shadow-[0_24px_70px_rgba(0,0,0,0.4)] ring-1 ring-white/15">
            {variant.videoUrl ? (
              <video src={variant.videoUrl} poster={variant.image || undefined} className="aspect-[4/3] w-full object-cover" autoPlay muted loop playsInline />
            ) : variant.image ? (
              <img src={variant.image} alt="" className="aspect-[4/3] w-full object-cover" />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center bg-[linear-gradient(135deg,#5c1535,#2a0430)] text-6xl" aria-hidden="true">🎬</div>
            )}
          </div>
        </section>

        {variant.body && (
          <section className="mx-auto mt-14 max-w-3xl px-4 md:px-6">
            <p className="whitespace-pre-line text-base leading-relaxed text-white/80">{variant.body}</p>
          </section>
        )}

        {page.showEnquiryForm && (
          <section ref={formRef} className="mx-auto mt-14 max-w-xl px-4 md:px-6">
            <div className="rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.3)] md:p-8">
              {sent ? (
                <div className="py-6 text-center" role="status">
                  <span className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${GOLD}`}><Check size={22} strokeWidth={3} aria-hidden="true" /></span>
                  <h2 className="font-display text-2xl font-bold text-[#3d0a24]">Thank you!</h2>
                  <p className="mt-1 text-sm text-[#5b2535]">Our team will call you shortly.</p>
                </div>
              ) : (
                <form onSubmit={onSubmit} noValidate className="space-y-4">
                  <h2 className="font-display text-2xl font-bold text-[#3d0a24]">Get a call back</h2>
                  <div>
                    <label htmlFor="lp-name" className="mb-1 block text-sm font-semibold text-[#3d0a24]">Your name</label>
                    <input id="lp-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value.slice(0, 100) })} autoComplete="name" className="w-full rounded-xl border border-[#f5d5e0] px-4 py-3 text-sm text-[#3d0a24] outline-none focus:border-[#c0125a] focus:ring-2 focus:ring-[#c0125a]/25" />
                  </div>
                  <div>
                    <label htmlFor="lp-mobile" className="mb-1 block text-sm font-semibold text-[#3d0a24]">Mobile number</label>
                    <input id="lp-mobile" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number" className="w-full rounded-xl border border-[#f5d5e0] px-4 py-3 text-sm text-[#3d0a24] outline-none focus:border-[#c0125a] focus:ring-2 focus:ring-[#c0125a]/25" />
                  </div>
                  <TheatreField id="lp-theatre" value={form.theatreId} onChange={(theatreId) => setForm({ ...form, theatreId })} />
                  <div>
                    <label htmlFor="lp-message" className="mb-1 block text-sm font-semibold text-[#3d0a24]">Anything we should know? <span className="font-normal text-[#7d4555]">(optional)</span></label>
                    <textarea id="lp-message" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value.slice(0, 500) })} placeholder="Date, number of guests, occasion" className="w-full resize-none rounded-xl border border-[#f5d5e0] px-4 py-3 text-sm text-[#3d0a24] outline-none focus:border-[#c0125a] focus:ring-2 focus:ring-[#c0125a]/25" />
                  </div>
                  {formError && <p role="alert" className="text-sm text-[#c2255c]">{formError}</p>}
                  <button type="submit" disabled={isPending} className="w-full rounded-full bg-[linear-gradient(135deg,#5c1535,#8b1a3a)] py-3.5 text-base font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
                    {isPending ? 'Sending…' : 'Request a call back'}
                  </button>
                  <p className="text-center text-[11px] text-[#7d4555]">We will contact you about your enquiry on this number, by call or WhatsApp.</p>
                </form>
              )}
            </div>
          </section>
        )}
      </main>
    </>
  )
}
