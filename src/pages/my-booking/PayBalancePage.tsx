import { useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, CreditCard, FileText, Shield, Users } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/EmptyState'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { bookingKeys } from '@/lib/api/queryKeys'
import { formatINR } from '@/lib/utils/currency'
import { formatDate, formatTime } from '@/lib/utils/date'
import { bookingApi } from '@/features/booking/api'
import { openCheckout } from '@/features/booking/checkout'
import { useBookingStatus } from '@/features/booking/hooks/useBookingStatus'
import { useWhatsappNumber } from '@/features/site/api'
import type { Booking } from '@/schemas/booking'

/** Sent here by the payment return page when a payment did not go through. */
export interface PayBalanceState { paymentFailed?: boolean }

const NOT_PAID = 'The payment was not completed. You can try again, or pay at the venue.'

/**
 * /my-booking/:bookingId/pay — the customer pays what is left on a confirmed booking.
 * The backend decides the amount; the private booking reference is enough to open it, so the
 * link in our WhatsApp messages works without logging in.
 */
export default function PayBalancePage() {
  const { bookingId = '' } = useParams()
  const navigate = useNavigate()
  const { state } = useLocation() as { state: PayBalanceState | null }
  const queryClient = useQueryClient()
  const whatsappNumber = useWhatsappNumber()
  const { data: booking, isLoading, isError, refetch } = useBookingStatus(bookingId || null)
  const [error, setError] = useState(state?.paymentFailed ? NOT_PAID : '')

  const pay = useMutation({
    mutationFn: async () => {
      const outcome = await openCheckout(await bookingApi.payBalance(bookingId))
      if (outcome.kind === 'verify') return bookingApi.verifyRazorpayPayment(outcome.payment)
      if (outcome.kind === 'check') navigate(`/book/payment-return?order_id=${encodeURIComponent(outcome.orderId)}`)
      if (outcome.kind === 'closed') setError(NOT_PAID)
      return null
    },
    onMutate: () => setError(''),
    onSuccess: (updated: Booking | null) => {
      if (!updated) return
      queryClient.setQueryData(bookingKeys.detail(bookingId), updated)
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
    },
    onError: (e: Error) => {
      setError(e.message || 'The payment could not start. Please try again.')
      refetch() // e.g. it was just paid at the venue
    },
  })

  const bookingPath = `/my-booking/${encodeURIComponent(bookingId)}`
  const helpLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi! I need help paying for my booking ${booking?.bookingNumber ?? ''}.`)}`

  return (
    <>
      <Seo title="Pay balance" description="Pay the balance of your BOB Talkies booking." noindex />
      <div className="theme-plum min-h-screen">
        <div className="mx-auto max-w-lg px-4 pb-28 pt-24 md:pb-16 md:pt-28">
          <Link to={bookingPath} className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-white">
            <ArrowLeft size={16} aria-hidden="true" /> My booking
          </Link>

          {isLoading ? (
            <Skeleton className="mt-6 h-80 w-full" rounded="lg" />
          ) : isError || !booking ? (
            <ErrorState title="Booking not found" retry={refetch} />
          ) : (
            <>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#F5C76A]">Booking {booking.bookingNumber}</p>
              <Heading booking={booking} />
              <BillCard booking={booking} />

              {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

              {booking.canPayBalance ? (
                <>
                  <Button className="mt-5" fullWidth size="lg" loading={pay.isPending} onClick={() => pay.mutate()}>
                    <CreditCard size={18} aria-hidden="true" /> Pay {formatINR(booking.balancePaise)}
                  </Button>
                  <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-text-secondary">
                    <Shield size={14} className="shrink-0" aria-hidden="true" /> Secure payment by our payment partner. We never store your card details.
                  </p>
                </>
              ) : booking.status === 'CONFIRMED' && (
                <Button asChild className="mt-5" fullWidth size="lg">
                  <Link to={`/invoice/${encodeURIComponent(booking.id)}`}><FileText size={18} aria-hidden="true" /> View / download invoice</Link>
                </Button>
              )}
              <Button asChild variant="whatsapp" fullWidth size="md" className="mt-4">
                <a href={helpLink} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} /> Questions? Chat with us</a>
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  )
}

function Heading({ booking }: { booking: Booking }) {
  if (booking.canPayBalance) {
    return <Title text="Pay your balance" note="Pay now and there is nothing left to pay at the venue." />
  }
  if (booking.status === 'CONFIRMED') {
    return <Title icon={<CheckCircle2 size={28} className="shrink-0 text-emerald-400" aria-hidden="true" />} text="All paid. Thank you!" note="There is nothing left to pay for this booking. See you soon!" />
  }
  return <Title text="Nothing to pay online" note="This booking is not open for online payment. Message us if you need help." />
}

function Title({ icon, text, note }: { icon?: ReactNode; text: string; note: string }) {
  return (
    <div aria-live="polite">
      <h1 className="mt-1 flex items-center gap-2 font-display text-3xl font-bold text-white">{icon}{text}</h1>
      <p className="mt-1 text-sm text-text-secondary">{note}</p>
    </div>
  )
}

function BillCard({ booking }: { booking: Booking }) {
  return (
    <div className="mt-6 space-y-3 rounded-3xl border border-[#8b1a3a]/15 bg-white p-5 shadow-sm">
      <p className="font-display text-xl font-semibold text-[#3d0a24]">{booking.theatreName}</p>
      <Detail icon={<CalendarDays size={16} />} text={formatDate(booking.date, 'EEE, dd MMM yyyy')} />
      <Detail icon={<Clock size={16} />} text={`${formatTime(booking.slotStart)} – ${formatTime(booking.slotEnd)}`} />
      <Detail icon={<Users size={16} />} text={`${booking.guests} guest${booking.guests === 1 ? '' : 's'}`} />
      <dl className="space-y-1.5 border-t border-[#8b1a3a]/10 pt-3 text-sm text-[#5b2535]">
        <Row label="Total" value={formatINR(booking.totalPaise)} />
        <Row label="Already paid" value={formatINR(booking.advancePaidPaise)} />
        <div className="border-t border-[#8b1a3a]/10 pt-2 text-lg font-bold text-[#3d0a24]">
          <Row label="Balance" value={formatINR(booking.balancePaise)} />
        </div>
      </dl>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3"><dt>{label}</dt><dd className="tabular-nums">{value}</dd></div>
}

function Detail({ icon, text }: { icon: ReactNode; text: string }) {
  return <p className="flex items-center gap-2 text-sm text-[#5b2535]"><span className="text-[#8b1a3a]" aria-hidden="true">{icon}</span>{text}</p>
}
