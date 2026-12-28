import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Clock3, Loader2, ShieldAlert } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { Button } from '@/components/ui/Button'
import { bookingApi } from '@/features/booking/api'
import { clearAllBookingStates } from '@/features/booking/state/booking.storage'
import { useWhatsappNumber } from '@/features/site/api'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

/** While the bank is still working, ask again every few seconds for up to two minutes. */
const POLL_MS = 4000
const MAX_POLLS = 30

/**
 * Where a Cashfree payment ends: after the popup closes, or when Cashfree sends the
 * customer back (?order_id=...). The backend asks Cashfree how the payment stands,
 * so nothing here is taken from the browser on trust.
 */
export default function PaymentReturnPage() {
  const [params] = useSearchParams()
  const orderId = params.get('order_id') ?? ''
  const navigate = useNavigate()
  const whatsappNumber = useWhatsappNumber()

  const [checks, setChecks] = useState(0)
  const { data, error } = useQuery({
    queryKey: ['payments', 'cashfree', orderId],
    queryFn: async () => {
      const result = await bookingApi.verifyCashfreePayment(orderId)
      setChecks((n) => n + 1)
      return result
    },
    enabled: Boolean(orderId),
    retry: 1,
    refetchInterval: (q) => (q.state.data?.status === 'pending' && q.state.dataUpdateCount < MAX_POLLS ? POLL_MS : false),
  })

  const status = data?.status
  const bookingRef = data?.booking.id
  const isBalance = data?.purpose === 'balance'

  useEffect(() => {
    if (!bookingRef) return
    if (isBalance) {
      // the balance page shows both: all paid, or pay again
      if (status === 'paid' || status === 'failed') {
        navigate(`/my-booking/${encodeURIComponent(bookingRef)}/pay`, { replace: true, state: { paymentFailed: status === 'failed' } })
      }
    } else if (status === 'paid') {
      clearAllBookingStates()
      navigate(`/book/success/${encodeURIComponent(bookingRef)}`, { replace: true })
    } else if (status === 'failed') {
      navigate(`/book/failed/${encodeURIComponent(bookingRef)}`, { replace: true })
    }
  }, [status, bookingRef, isBalance, navigate])

  const number = data?.booking.bookingNumber ?? ''
  const waLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi! I paid for booking ${number || orderId} and need help.`)}`
  const stillPending = status === 'pending' && checks >= MAX_POLLS

  let icon = <Loader2 size={34} className="animate-spin text-[#8b1a3a]" aria-hidden="true" />
  let title = 'Confirming your payment…'
  let message = 'Please keep this page open. This takes a few seconds.'
  if (!orderId || error) {
    icon = <ShieldAlert size={34} className="text-[#c2255c]" aria-hidden="true" />
    title = 'We could not check this payment'
    message = 'If money was taken from your account, message us with your booking details and we will sort it out.'
  } else if (status === 'refund_pending' && isBalance) {
    icon = <ShieldAlert size={34} className="text-[#c2255c]" aria-hidden="true" />
    title = 'This balance was already settled'
    message = 'Your booking is safe. The amount you paid now is being refunded to you in full automatically (banks take 5–7 working days).'
  } else if (status === 'refund_pending') {
    icon = <ShieldAlert size={34} className="text-[#c2255c]" aria-hidden="true" />
    title = 'Your slot hold had expired'
    message = 'Your payment arrived after the slot was released, so we could not confirm the booking. The full amount is being refunded to you automatically (banks take 5–7 working days). Please book again.'
  } else if (stillPending) {
    icon = <Clock3 size={34} className="text-[#8f6420]" aria-hidden="true" />
    title = 'Your bank is still processing'
    message = `${isBalance ? 'We will update your booking' : 'We will confirm your booking'} as soon as the payment completes. You can check it in My Bookings, or message us.`
  }
  const bookAgain = status === 'refund_pending' && !isBalance
  const settled = !orderId || Boolean(error) || status === 'refund_pending' || stillPending

  return (
    <>
      <Seo title="Payment" description="Checking your payment for BOB Talkies." noindex />
      <div className="flex min-h-screen items-center justify-center px-4 pb-16 pt-24 md:pt-28">
        <div className="w-full max-w-md rounded-[2rem] bg-white p-7 text-center shadow-[0_24px_60px_rgba(107,35,152,0.18)] ring-1 ring-[#f0e1f3]" aria-live="polite">
          <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#f3ecf8]">{icon}</span>
          <h1 className="font-display text-2xl font-bold text-[#2a0e4f]">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5b4578]">{message}</p>
          {number && <p className="mt-3 text-xs text-[#7d6a96]">Booking no.: <span className="font-mono font-semibold">{number}</span></p>}
          {settled && (
            <div className="mt-6 space-y-3">
              <Button asChild variant="whatsapp" fullWidth size="lg">
                <a href={waLink} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} /> Message us on WhatsApp</a>
              </Button>
              <Button asChild variant="secondary" fullWidth>
                <Link to={bookAgain ? '/book' : '/my-booking'}>{bookAgain ? 'Book again' : 'My Bookings'}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
