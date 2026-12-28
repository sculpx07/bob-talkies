import { useState, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useBooking } from '../../state/booking.context'
import { bookingApi, type PayOrderResponse, type RazorpayVerifyRequest } from '../../api'
import { loadRazorpayCheckout } from '../../razorpay'
import { PriceSummary } from '../PriceSummary'
import { motion } from 'framer-motion'
import { formatINR } from '@/lib/utils/currency'
import { openCashfreeCheckout } from '@/features/booking/cashfree'
import { advancePercentText } from '@/features/booking/advance'
import { Check, CreditCard, Shield, Star } from 'lucide-react'
import { trackEvent } from '@/features/tracking/events'
import { metaBrowserIds } from '@/features/tracking/tags'
import { tidyName } from '../../celebrationNames'
import { clearBookingState } from '../../state/booking.storage'
import { ApiError } from '@/lib/api/client'
import { useSiteConfig } from '@/features/site/api'
import { customerSession } from '@/features/auth/session'
import { useToast } from '@/components/ui/Toast'
import { arrivedWithReferralCode } from '@/features/rewards/api'
import { getAttribution } from '@/features/tracking/attribution'
import { getLanding } from '@/features/landing/landing'

export function PaymentStep() {
  const { state, dispatch, storageKey } = useBooking()
  const navigate = useNavigate()
  const [payFull, setPayFull] = useState(false)
  const payLock = useRef(false)
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const { data: site } = useSiteConfig()
  const allowFullPayment = site?.pricing.allowFullPayment ?? true

  const quote = state.serverQuote
  const advanceAmount = quote?.advancePaise ?? 0
  // the theatre's advance: "30%", or nothing extra for a fixed amount
  const advanceShare = advancePercentText(quote ? { type: quote.advanceType ?? 'percent', percent: quote.advancePercent } : null)
  const totalAmount = quote?.totalPaise ?? 0
  const payAmount = payFull ? totalAmount : advanceAmount
  // BOB Points the signed-in customer can put towards this booking
  const points = quote?.points
  const canUsePoints = Boolean(points && points.usable > 0)

  const { mutate: createBooking, isPending: creating } = useMutation({
    mutationFn: () =>
      bookingApi.createBooking({
        theatreId: state.theatreId!,
        date: state.date!,
        slotId: state.slotId!,
        occasion: state.occasion!,
        guests: state.guests + state.kids,
        decoration: state.decoration,
        addonIds: state.addonIds,
        food: state.food,
        // kids under 5 (every 5 count as one guest); only the package booking flow sets a package
        kids: state.kids,
        ...(state.packageId && { packageId: state.packageId }),
        couponCode: state.couponCode ?? undefined,
        customerName: state.customerName,
        customerMobile: state.customerMobile,
        customerEmail: state.customerEmail || undefined,
        // checked again by the backend against the occasion's name fields
        celebrationNames: state.celebrationNames.map(tidyName),
        specialInstructions: [
          state.customRequest && `Cake request: ${state.customRequest}`,
          state.addonRequest && `Add-on request: ${state.addonRequest}`,
          state.specialInstructions,
        ].filter(Boolean).join('\n') || undefined,
        consentTnC: state.consentTnC,
        consentWhatsapp: state.consentWhatsapp,
        ...(state.usePoints && canUsePoints && { usePoints: true }),
        referralCode: arrivedWithReferralCode(),
        attribution: getAttribution(),
        landing: getLanding(),
      }),
    onSuccess: (booking) => {
      queryClient.invalidateQueries({ queryKey: ['rewards'] }) // points spent on it
      dispatch({ type: 'SET_BOOKING_ID', bookingId: booking.id, expiresAt: booking.slotHoldExpiresAt ?? '' })
      proceedToPayment(booking.id)
    },
    onError: (e: Error) => failed(e),
  })

  const { mutate: payOrder, isPending: paying } = useMutation({
    mutationFn: (bookingId: string) => bookingApi.payBooking(bookingId, { payFull }),
    onSuccess: (order, bookingId) => {
      // an attempt only: the backend records payment_success when the money really arrives
      // Meta browser ids (only with marketing consent) let the server copy of the purchase be matched
      trackEvent('payment_initiated', { payFull, provider: order.provider, ...metaBrowserIds() }, { bookingRef: bookingId, occasion: state.occasion, valuePaise: order.amount })
      openGateway(order, bookingId)
    },
    onError: (e: Error) => failed(e),
  })

  /** Shows the reason and unlocks the button; an expired hold means the next tap creates a new booking. */
  function failed(e: Error) {
    // no login (or an expired one) for this number: verify it again on the details step
    if (e instanceof ApiError && (e.status === 401 || e.code === 'MOBILE_NOT_VERIFIED')) {
      customerSession.clear()
      dispatch({ type: 'SET_VERIFIED_MOBILE', mobile: null })
      dispatch({ type: 'GO_STEP', step: 4 })
      toast('info', 'Please verify your mobile number', 'We will send you a fresh OTP before you pay.')
      payLock.current = false
      return
    }
    // the hold is over (or the late payment is being returned): the next tap starts a new booking
    if (e instanceof ApiError && ['HOLD_EXPIRED', 'REFUND_PENDING', 'PAYMENT_RELEASED'].includes(e.code ?? '')) dispatch({ type: 'CLEAR_BOOKING' })
    setError(e.message || 'Something went wrong. Please try again.')
    payLock.current = false
  }

  function proceedToPayment(bookingId: string) {
    payOrder(bookingId)
  }

  // Razorpay's success handler -> the backend checks the signature and the payment, then confirms the booking
  const { mutate: verifyPayment, isPending: confirming } = useMutation({
    mutationFn: (body: RazorpayVerifyRequest) => bookingApi.verifyRazorpayPayment(body),
    onSuccess: (booking) => {
      clearBookingState(storageKey)
      navigate(`/book/success/${encodeURIComponent(booking.id)}`)
    },
    onError: (e: Error) => failed(e),
  })

  async function openGateway(order: PayOrderResponse, bookingId: string) {
    // Cashfree (in use): popup checkout; however it ends, the return page asks the backend how the payment stands
    if (order.provider === 'cashfree') {
      if (!order.paymentSessionId) return failed(new Error('The payment could not start. Please try again.'))
      try {
        const result = await openCashfreeCheckout(order.paymentSessionId, order.key)
        // redirect: Cashfree takes the customer to the return page itself
        if (!result.redirect) navigate(`/book/payment-return?order_id=${encodeURIComponent(order.gatewayOrderId)}`)
      } catch (e) {
        failed(e as Error)
      }
      return
    }

    if (order.provider !== 'razorpay') return failed(new Error('Online payment is not available right now. Please call or WhatsApp us to book.'))

    // Razorpay: the checkout closes when the slot hold ends, so nobody pays for a slot that is gone
    const secondsLeft = order.holdExpiresAt ? Math.floor((new Date(order.holdExpiresAt).getTime() - Date.now()) / 1000) : null
    if (secondsLeft !== null && secondsLeft < 30) {
      dispatch({ type: 'CLEAR_BOOKING' })
      return failed(new Error('Your slot hold has expired. Please tap Pay again to start a new booking.'))
    }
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
        notes: { bookingRef: bookingId },
        theme: { color: '#8b1a3a' },
        ...(secondsLeft !== null && { timeout: secondsLeft }),
        handler: (response) => verifyPayment({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        }),
        // closed without paying: the slot stays held for a few minutes, so the failed page offers a retry
        modal: { ondismiss: () => navigate(`/book/failed/${encodeURIComponent(bookingId)}`) },
      }).open()
    } catch (e) {
      failed(e as Error)
    }
  }

  function handlePay() {
    if (payLock.current) return
    payLock.current = true
    setError('')
    dispatch({ type: 'SET_PAY_FULL', payFull })
    if (state.bookingId) {
      proceedToPayment(state.bookingId)
    } else {
      createBooking()
    }
  }

  const isLoading = creating || paying || confirming

  const options = [
    { full: false, title: advanceShare ? `Pay Advance (${advanceShare})` : 'Pay Advance', amount: advanceAmount, note: `Remaining ${formatINR(totalAmount - advanceAmount)} at the venue.` },
    { full: true, title: 'Pay Full Amount', amount: totalAmount, note: 'Nothing due at the venue.' },
  ].filter((o) => !o.full || allowFullPayment)

  return (
    <div>
      <h2 className="mb-1 font-display text-3xl font-bold text-[#3d0a24] md:text-4xl">Confirm and Pay</h2>
      <p className="mb-7 text-sm text-[#5b2535]">Review your booking and choose how much to pay.</p>

      <PriceSummary />

      {/* BOB Points: pay part of the booking with them */}
      {canUsePoints && points && (
        <button
          type="button"
          role="switch"
          aria-checked={state.usePoints}
          onClick={() => dispatch({ type: 'SET_USE_POINTS', usePoints: !state.usePoints })}
          className={`bk-glass-card mt-6 flex w-full items-center gap-4 rounded-3xl border-2 p-5 text-left transition-colors ${state.usePoints ? 'border-[#F5C76A]' : 'border-transparent'}`}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5C76A]/25" aria-hidden="true">
            <Star size={20} fill="#F5C76A" stroke="none" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-[#5b2535]">Use my BOB Points</span>
            <span className="block text-xs text-[#7d4555]">
              {state.usePoints && points.used > 0
                ? `${points.used.toLocaleString('en-IN')} pts used · ${formatINR(points.discountPaise)} off`
                : `Use ${points.usable.toLocaleString('en-IN')} of your ${points.balance.toLocaleString('en-IN')} pts and save ${formatINR(points.usable * points.pointValuePaise)}`}
            </span>
          </span>
          <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${state.usePoints ? 'bg-[#F5C76A]' : 'bg-white/30'}`} aria-hidden="true">
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${state.usePoints ? 'left-[1.375rem]' : 'left-0.5'}`} />
          </span>
        </button>
      )}

      {/* Payment choice */}
      <p className="mb-3 mt-8 text-xs font-bold uppercase tracking-[0.18em] text-[#8b1a3a]">How would you like to pay?</p>
      <div role="radiogroup" aria-label="Payment option" className="grid gap-4 sm:grid-cols-2">
        {options.map((o, i) => {
          const active = payFull === o.full
          return (
            <motion.button
              key={o.title}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setPayFull(o.full)}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className={`relative rounded-3xl p-5 text-left transition-shadow duration-300 ${
                active
                  ? 'bk-glass-card border-2 border-[#F5C76A]'
                  : 'bk-glass-card border-2 border-transparent'
              }`}
            >
              <span
                className={`absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                  active ? 'border-[#F5C76A] bg-[#F5C76A]' : 'border-white/40'
                }`}
                aria-hidden="true"
              >
                {active && <Check size={13} strokeWidth={3} className="!text-[#3d0a24]" />}
              </span>
              <p className="text-sm font-semibold text-[#5b2535]">{o.title}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-[#5c1535]">{formatINR(o.amount)}</p>
              <p className="mt-1 text-xs text-[#7d4555]">{o.note}</p>
            </motion.button>
          )
        })}
      </div>

      {/* Security notice */}
      <div className="mt-5 flex items-center gap-2 rounded-2xl bg-emerald-400/20 px-4 py-3 text-xs text-emerald-200">
        <Shield size={15} className="shrink-0 text-emerald-600" aria-hidden="true" />
        Payments are processed securely by our payment partner. We never store your card details.
      </div>

      {error && <p role="alert" className="mt-5 rounded-2xl bg-[#fdecf2] px-4 py-3 text-center text-sm font-medium text-[#c2255c]">{error}</p>}

      <motion.button
        type="button"
        onClick={handlePay}
        disabled={isLoading}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        className="mt-6 mb-24 flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] px-6 py-4 text-base font-semibold text-white shadow-[0_14px_34px_rgba(107,35,152,0.4)] disabled:opacity-60"
      >
        <CreditCard size={18} aria-hidden="true" />
        {confirming ? 'Confirming your payment…' : isLoading ? 'Processing…' : `Pay ${formatINR(payAmount)} Securely`}
      </motion.button>
    </div>
  )
}
