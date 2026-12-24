import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Check, Clock, Shield, Sparkles, Users } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { Button } from '@/components/ui/Button'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { ApiError } from '@/lib/api/client'
import { formatINR } from '@/lib/utils/currency'
import { formatDate, formatTime } from '@/lib/utils/date'
import { useSiteConfig, useWhatsappNumber } from '@/features/site/api'
import { bookingApi, type PayOrderResponse } from '@/features/booking/api'
import { openCashfreeCheckout } from '@/features/booking/cashfree'
import { loadRazorpayCheckout } from '@/features/booking/razorpay'
import { payLinkApi, type PayLink } from '@/features/pay-link/api'

/** Seconds left until `iso`, updated every second (0 when it has passed). */
function useSecondsLeft(iso: string | null | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!iso) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [iso])
  return iso ? Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000)) : 0
}

const words = (slug: string) => slug.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * /pay/:token — a booking our team prepared and sent on WhatsApp. Opening it holds the slot for the
 * hold time; the customer then pays the advance (or the full amount) like a website booking.
 */
export default function PayLinkPage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const whatsappNumber = useWhatsappNumber()
  const { data: site } = useSiteConfig()
  const allowFullPayment = site?.pricing.allowFullPayment ?? true
  const [payFull, setPayFull] = useState(false)
  const [error, setError] = useState('')
  const holdTried = useRef(false)

  const query = useQuery({ queryKey: ['pay-link', token], queryFn: () => payLinkApi.get(token), enabled: Boolean(token), retry: false })
  const setLink = (link: PayLink) => queryClient.setQueryData(['pay-link', token], link)

  const hold = useMutation({
    mutationFn: () => payLinkApi.hold(token),
    onSuccess: setLink,
    onError: (e: Error) => setError(e.message || 'The slot could not be held. Please try again.'),
  })

  const link = query.data
  const open = link && (link.status === 'awaiting_confirmation' || link.status === 'awaiting_payment')
  const secondsLeft = useSecondsLeft(link?.hold?.expiresAt)
  const held = Boolean(link?.hold) && secondsLeft > 0

  // the customer is here: hold the slot for them (once; again only when they ask)
  useEffect(() => {
    if (!open || link?.hold || holdTried.current) return
    holdTried.current = true
    hold.mutate()
  }, [open, link?.hold]) // eslint-disable-line react-hooks/exhaustive-deps

  const verifyRazorpay = useMutation({
    mutationFn: bookingApi.verifyRazorpayPayment,
    onSuccess: (booking) => navigate(`/book/success/${encodeURIComponent(booking.id)}`),
    onError: (e: Error) => setError(e.message),
  })

  async function openGateway(order: PayOrderResponse, bookingRef: string) {
    if (order.provider === 'cashfree') {
      if (!order.paymentSessionId) return setError('The payment could not start. Please try again.')
      try {
        const result = await openCashfreeCheckout(order.paymentSessionId, order.key)
        if (!result.redirect) navigate(`/book/payment-return?order_id=${encodeURIComponent(order.gatewayOrderId)}`)
      } catch (e) {
        setError((e as Error).message)
      }
      return
    }
    if (order.provider !== 'razorpay') return setError('Online payment is not available right now. Please contact us on WhatsApp.')
    const left = order.holdExpiresAt ? Math.floor((new Date(order.holdExpiresAt).getTime() - Date.now()) / 1000) : null
    try {
      const Razorpay = await loadRazorpayCheckout()
      new Razorpay({
        key: order.key,
        order_id: order.gatewayOrderId,
        amount: order.amount,
        currency: order.currency,
        name: order.name ?? 'BOB Talkies',
        description: order.description ?? 'Private theatre booking',
        prefill: order.prefill,
        notes: { bookingRef },
        theme: { color: '#8b1a3a' },
        ...(left !== null && { timeout: left }),
        handler: (r) => verifyRazorpay.mutate({ razorpayOrderId: r.razorpay_order_id, razorpayPaymentId: r.razorpay_payment_id, razorpaySignature: r.razorpay_signature }),
        // closed without paying: the slot stays held until the timer ends
        modal: { ondismiss: () => setError('Payment was not completed. Your slot is still held: you can try again.') },
      }).open()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const pay = useMutation({
    mutationFn: (bookingRef: string) => bookingApi.payBooking(bookingRef, { payFull }),
    onSuccess: (order, bookingRef) => openGateway(order, bookingRef),
    onError: (e: Error) => {
      if (e instanceof ApiError && e.code === 'HOLD_EXPIRED') query.refetch()
      setError(e.message || 'The payment could not start. Please try again.')
    },
  })

  const helpLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi! I need help with my booking ${link?.number ?? ''}.`)}`

  if (query.isLoading) {
    return <div className="theme-plum flex min-h-screen items-center justify-center pt-20 text-sm text-text-secondary">Loading your booking…</div>
  }
  if (query.isError || !link) {
    return (
      <Message title="Link not found" text="This payment link is not valid. Please check the link or contact us." helpLink={helpLink} />
    )
  }
  if (link.status === 'paid') {
    return (
      <Message
        title="Booking confirmed"
        text={`Booking ${link.number} is paid and confirmed. See you at ${link.theatre}!`}
        helpLink={helpLink}
        action={link.bookingRef ? <Button asChild fullWidth size="lg"><Link to={`/book/success/${encodeURIComponent(link.bookingRef)}`}>View my booking</Link></Button> : null}
        success
      />
    )
  }
  if (!open) {
    return (
      <Message
        title={link.status === 'expired' ? 'This offer has expired' : 'This offer is no longer available'}
        text="Please contact us on WhatsApp and we will help you pick a slot."
        helpLink={helpLink}
      />
    )
  }

  const payAmount = payFull ? link.totalPaise : link.advancePaise
  const busy = pay.isPending || hold.isPending || verifyRazorpay.isPending

  return (
    <>
      <Seo title="Complete your booking" description="Review your booking and pay to confirm it." noindex />
      {/* the site's plum backdrop with light text; the booking card stays white */}
      <div className="theme-plum min-h-screen">
        <div className="mx-auto max-w-lg px-4 pb-16 pt-24 md:pt-28">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F5C76A]">Booking {link.number}</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">{link.customerName ? `${link.customerName}, your` : 'Your'} celebration is ready</h1>
          <p className="mt-1 text-sm text-text-secondary">Check the details and pay to confirm it.</p>

          <div className="mt-6 space-y-3 rounded-3xl border border-[#8b1a3a]/15 bg-white p-5 shadow-sm">
            <p className="font-display text-xl font-semibold text-[#3d0a24]">{link.theatre}</p>
            <Detail icon={<CalendarDays size={16} />} text={formatDate(link.date, 'EEE, dd MMM yyyy')} />
            <Detail icon={<Clock size={16} />} text={`${formatTime(link.startTime)} – ${formatTime(link.endTime)}`} />
            <Detail icon={<Users size={16} />} text={`${link.guests} guest${link.guests === 1 ? '' : 's'}`} />
            {link.occasion && <Detail icon={<Sparkles size={16} />} text={`${words(link.occasion)}${link.decoration ? ' · with decoration' : ''}`} />}

            <div className="space-y-1.5 border-t border-[#8b1a3a]/10 pt-3 text-sm">
              {link.lineItems.map((line, i) => (
                <div key={i} className="flex justify-between gap-3 text-[#5b2535]">
                  <span>{line.label}</span>
                  <span className="shrink-0 tabular-nums">{line.included ? 'included' : formatINR(line.paise)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-[#8b1a3a]/10 pt-2 font-semibold text-[#3d0a24]">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(link.totalPaise)}</span>
              </div>
            </div>
          </div>

          {/* the hold */}
          <div className={`mt-4 rounded-2xl px-4 py-3 text-sm ${held ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
            {hold.isPending ? 'Holding your slot…' : held ? (
              <span className="flex items-center gap-2"><Shield size={16} /> Your slot is held for <strong className="tabular-nums">{clock(secondsLeft)}</strong>. Pay before the timer ends.</span>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{link.hold ? 'Your hold has ended.' : 'Your slot is not held yet.'}</span>
                <Button size="sm" variant="secondary" loading={hold.isPending} onClick={() => { setError(''); hold.mutate() }}>Hold my slot</Button>
              </div>
            )}
          </div>

          {/* how much */}
          <div role="radiogroup" aria-label="Payment option" className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              { full: false, title: 'Pay advance', amount: link.advancePaise, note: `Remaining ${formatINR(link.totalPaise - link.advancePaise)} at the venue.` },
              { full: true, title: 'Pay full amount', amount: link.totalPaise, note: 'Nothing due at the venue.' },
            ].filter((o) => !o.full || allowFullPayment).map((o) => (
              <button
                key={o.title}
                type="button"
                role="radio"
                aria-checked={payFull === o.full}
                onClick={() => setPayFull(o.full)}
                className={`relative rounded-2xl border-2 bg-white p-4 text-left ${payFull === o.full ? 'border-[#F5C76A]' : 'border-transparent'}`}
              >
                {payFull === o.full && <Check size={16} className="absolute right-3 top-3 text-[#8b1a3a]" aria-hidden="true" />}
                <p className="text-sm font-semibold text-[#5b2535]">{o.title}</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-[#5c1535]">{formatINR(o.amount)}</p>
                <p className="mt-1 text-xs text-[#7d4555]">{o.note}</p>
              </button>
            ))}
          </div>

          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

          <Button
            className="mt-5"
            fullWidth
            size="lg"
            loading={busy}
            disabled={!held || !link.hold}
            onClick={() => { setError(''); if (link.hold) pay.mutate(link.hold.bookingRef) }}
          >
            Pay {formatINR(payAmount)} and confirm
          </Button>
          <Button asChild variant="whatsapp" fullWidth size="md" className="mt-3">
            <a href={helpLink} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} /> Questions? Chat with us</a>
          </Button>
        </div>
      </div>
    </>
  )
}

function Detail({ icon, text }: { icon: React.ReactNode; text: string }) {
  return <p className="flex items-center gap-2 text-sm text-[#5b2535]"><span className="text-[#8b1a3a]" aria-hidden="true">{icon}</span>{text}</p>
}

function Message({ title, text, helpLink, action, success }: { title: string; text: string; helpLink: string; action?: React.ReactNode; success?: boolean }) {
  return (
    <>
      <Seo title={title} description={text} noindex />
      <div className="theme-plum flex min-h-screen items-center justify-center px-4 pt-16 md:pt-20">
        <div className="w-full max-w-sm space-y-3 text-center">
          <h1 className={`font-display text-3xl ${success ? 'text-[#F5C76A]' : 'text-text-primary'}`}>{title}</h1>
          <p className="text-text-secondary">{text}</p>
          {action}
          <Button asChild variant="whatsapp" fullWidth size="lg">
            <a href={helpLink} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} /> Chat with us on WhatsApp</a>
          </Button>
          <Button asChild variant="ghost" fullWidth size="md"><Link to="/">Back to home</Link></Button>
        </div>
      </div>
    </>
  )
}
