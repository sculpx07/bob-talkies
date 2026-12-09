import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useBooking } from '@/features/booking/state/booking.context'
import { motion } from 'framer-motion'
import { useBookingStatus } from '@/features/booking/hooks/useBookingStatus'
import { Seo } from '@/components/seo/Seo'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatINR } from '@/lib/utils/currency'
import { formatDate, formatTime } from '@/lib/utils/date'
import { Check, Calendar, MapPin, QrCode, Users, ArrowRight, Sparkles, Gift, Share2, Star, FileText } from 'lucide-react'
import { referralUrl, shareLink, useMyRewards, useRewardsProgram } from '@/features/rewards/api'
import { useWhatsappNumber } from '@/features/site/api'
import { trackEvent, trackOutcome } from '@/features/tracking/events'
import { trackBookingConversion } from '@/features/tracking/tags'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

const EASE = [0.22, 1, 0.36, 1] as const
const CONFETTI = [
  { c: '#f472b6', x: '12%', y: '10%', r: 12 }, { c: '#f5bd61', x: '86%', y: '8%', r: 45 },
  { c: '#a81a3a', x: '6%', y: '48%', r: -20 }, { c: '#f5bd61', x: '94%', y: '46%', r: 30 },
  { c: '#d9126a', x: '20%', y: '88%', r: 60 }, { c: '#f472b6', x: '80%', y: '90%', r: -35 },
]

export default function BookSuccessPage() {
  const whatsappNumber = useWhatsappNumber()
  const { bookingId } = useParams()
  const { dispatch } = useBooking()
  useEffect(() => { dispatch({ type: 'RESET' }) }, [dispatch])
  const { data: booking, isLoading } = useBookingStatus(bookingId ?? null)

  // BOB Points are added by the backend once the celebration is completed; this shows what is coming
  const program = useRewardsProgram()
  const { data: myRewards } = useMyRewards()
  const reward = program?.enabled && myRewards && booking?.status === 'CONFIRMED'
    ? {
        points: myRewards.pointsPerBooking + (myRewards.repeatGuest.active ? myRewards.repeatGuest.bonusPoints : 0),
        total: myRewards.balance,
        repeatGuest: myRewards.repeatGuest.active,
        code: myRewards.referral.code,
        friendPoints: myRewards.referral.friendPoints,
      }
    : null

  const waLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi! I just booked a private theatre (Booking no. ${booking?.bookingNumber ?? bookingId}). Need help with my booking.`)}`
  const confirmed = booking?.status === 'CONFIRMED'

  // The backend has confirmed this booking and recorded payment_success / booking_confirmed itself.
  // This is the browser copy for GTM (GA4, Google Ads, Meta Pixel), sent once per booking with the
  // same event ids, so the two copies are matched and a page refresh does not count again.
  const bookingNumber = booking?.bookingNumber
  useEffect(() => {
    if (!confirmed || !booking || !bookingNumber) return
    const details = { occasion: booking.occasion, theatre: booking.theatreName, date: booking.date, guests: booking.guests, coupon: booking.couponCode }
    if (booking.advancePaidPaise > 0) trackOutcome('payment_success', bookingNumber, details, booking.advancePaidPaise)
    trackOutcome('booking_confirmed', bookingNumber, details, booking.totalPaise)
    // tags loaded straight from Settings → Website (Google Ads conversion, GA4, Meta Pixel)
    trackBookingConversion({ bookingNumber, valuePaise: booking.totalPaise })
  }, [confirmed, bookingNumber]) // eslint-disable-line react-hooks/exhaustive-deps

  // the customer's own referral code is on screen
  const referralCode = reward?.code
  useEffect(() => {
    if (referralCode) trackEvent('view_referral_code', { code: referralCode, page: 'booking_success' })
  }, [referralCode])

  return (
    <>
      <Seo title="Booking Confirmed" description="Your private theatre booking is confirmed." noindex />
      <div className="relative flex min-h-screen items-center justify-center px-4 pb-16 pt-24 md:pt-28" style={{
          backgroundColor: '#430948',
          backgroundImage: [
            'radial-gradient(ellipse 48% 18% at 78% 20%, rgba(150,14,128,0.62), rgba(150,14,128,0) 100%)',
            'radial-gradient(ellipse 42% 20% at 16% 50%, rgba(122,10,112,0.55), rgba(122,10,112,0) 100%)',
            'radial-gradient(ellipse 50% 14% at 68% 84%, rgba(140,12,120,0.55), rgba(140,12,120,0) 100%)',
            'linear-gradient(180deg, #2a0430 0%, #430948 100%)',
          ].join(','),
          backgroundSize: '100% 1600px, 100% 1600px, 100% 1600px, 100% 600px',
          backgroundRepeat: 'repeat-y, repeat-y, repeat-y, no-repeat',
        }}>
        {confirmed && CONFETTI.map((d, i) => (
          <motion.span
            key={i}
            className="pointer-events-none absolute h-3 w-3 rounded-sm"
            style={{ left: d.x, top: d.y, background: d.c, rotate: d.r }}
            initial={{ opacity: 0, y: -60, scale: 0 }}
            animate={{ opacity: [0, 1, 1], y: [-60, 0, -10, 0], scale: 1 }}
            transition={{ duration: 1.2, delay: 0.4 + i * 0.1, ease: EASE }}
            aria-hidden="true"
          />
        ))}

        <div className="w-full max-w-xl">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="mx-auto h-20 w-20" rounded="full" />
              <Skeleton className="mx-auto h-8 w-2/3" />
              <Skeleton className="h-56 w-full" rounded="lg" />
            </div>
          ) : !confirmed ? (
            <div className="text-center">
              <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-[#c0125a] border-t-transparent" />
              <p className="mb-2 font-display text-2xl font-bold text-white">Verifying your payment…</p>
              <p className="text-sm text-white/80">Please wait while we confirm your booking. This usually takes a few seconds.</p>
            </div>
          ) : (
            <>
              {/* Success header */}
              <div className="mb-8 text-center">
                <motion.div
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 12 }}
                  className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] text-white shadow-[0_16px_40px_rgba(107,35,152,0.4)]"
                >
                  <motion.span
                    className="absolute inset-0 rounded-full ring-4 ring-[#d9126a]/40"
                    animate={{ scale: [1, 1.35], opacity: [0.8, 0] }}
                    transition={{ duration: 1.6, repeat: 2, ease: 'easeOut', delay: 0.5 }}
                    aria-hidden="true"
                  />
                  <Check size={44} strokeWidth={3} aria-hidden="true" />
                </motion.div>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.7, ease: EASE }}
                  className="font-cursive text-3xl font-semibold text-[#F5C76A] md:text-4xl"
                >
                  Hooray!
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.7, ease: EASE }}
                  className="font-display text-4xl font-bold text-white md:text-5xl"
                >
                  Booking Confirmed
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="mt-2 text-white/85"
                >
                  Your private theatre experience is all set. Get ready to celebrate!
                </motion.p>
              </div>

              {/* Ticket */}
              <motion.div
                initial={{ opacity: 0, y: 60, rotateX: -15 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ delay: 0.5, duration: 0.9, ease: EASE }}
                style={{ transformPerspective: 1200 }}
                className="relative overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_rgba(107,35,152,0.2)] ring-1 ring-[#f5d5e0]"
              >
                <div className="relative flex items-center justify-between overflow-hidden bg-[linear-gradient(135deg,#5c1535,#8b1a3a_60%,#d9126a)] px-6 py-5 text-white">
                  <span className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10 blur-xl" aria-hidden="true" />
                  <div className="relative">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">Booking no.</p>
                    <p className="font-mono text-lg font-bold tracking-wider">{booking.bookingNumber ?? booking.id}</p>
                  </div>
                  <span className="relative flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
                    <Sparkles size={12} /> CONFIRMED
                  </span>
                </div>

                <div className="space-y-4 p-6">
                  {[
                    { icon: MapPin, title: booking.theatreName, sub: 'Kukatpally, Hyderabad' },
                    { icon: Calendar, title: formatDate(booking.date), sub: `${formatTime(booking.slotStart)} – ${formatTime(booking.slotEnd)}` },
                    { icon: Users, title: `${booking.guests} Guests`, sub: booking.packageName ?? booking.theatreName },
                  ].map((row, i) => (
                    <motion.div
                      key={row.title}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.9 + i * 0.12, duration: 0.6, ease: EASE }}
                      className="flex items-center gap-4"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f6e6ef] text-[#8b1a3a]">
                        <row.icon size={20} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-semibold text-[#3d0a24]">{row.title}</p>
                        <p className="text-xs text-[#7d4555]">{row.sub}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* perforation */}
                <div className="relative">
                  <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#fff7f0] ring-1 ring-[#f5d5e0]" aria-hidden="true" />
                  <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#fff7f0] ring-1 ring-[#f5d5e0]" aria-hidden="true" />
                  <div className="mx-6 border-t-2 border-dashed border-[#e3cbe6]" />
                </div>

                <div className="grid grid-cols-3 gap-3 p-6 text-center">
                  <div className="rounded-2xl bg-[#fdf6ff] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7d4555]">Total</p>
                    <p className="mt-1 text-lg font-bold text-[#5c1535]">{formatINR(booking.totalPaise)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#e7f7ee] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Advance paid</p>
                    <p className="mt-1 text-lg font-bold text-emerald-800">{formatINR(booking.advancePaidPaise)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#fff1d6] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8f6420]">At venue</p>
                    <p className="mt-1 text-lg font-bold text-[#4a2a00]">{formatINR(booking.balancePaise)}</p>
                  </div>
                </div>
              </motion.div>

              {/* Check-in instructions reminder */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.15, duration: 0.6, ease: EASE }}
                className="mt-5 flex items-center gap-4 rounded-2xl p-4 ring-1 ring-[#c9a84c]/30"
                style={{ background: 'rgba(201,168,76,0.08)' }}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl" aria-hidden="true">📋</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm">Check-in Instructions</p>
                  <p className="text-xs text-white/60">Please read our theatre rules before your visit</p>
                </div>
                <Link
                  to="/checkin"
                  className="shrink-0 rounded-full border border-[#c9a84c]/50 px-3 py-1.5 text-xs font-semibold text-[#f5c76a] hover:bg-[#c9a84c]/15 transition-colors"
                >
                  Read →
                </Link>
              </motion.div>

              {/* Digital pass */}
              {booking.passToken && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2, duration: 0.7, ease: EASE }}
                  className="mt-5 flex items-center gap-4 rounded-2xl bg-white/10 p-4"

                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#f5d7a1,#e0a94a_55%,#c9933a)] !text-[#3d0a24]"><QrCode size={22} aria-hidden="true" /></span>
                  <div className="flex-1">
                    <p className="font-semibold text-white">Your Digital Pass</p>
                    <p className="text-xs text-white/75">Show this at the venue for entry</p>
                  </div>
                  <Link to={`/pass/${booking.passToken}`} className="group flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#f5d7a1,#e0a94a_55%,#c9933a)] px-4 py-2 text-sm font-semibold !text-[#3d0a24]">
                    View <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              )}

              {/* Event confirmation & invoice */}
              {booking.status === 'CONFIRMED' && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.25, duration: 0.7, ease: EASE }}
                  className="mt-3 flex items-center gap-4 rounded-2xl bg-white/10 p-4"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#f5c76a]"><FileText size={22} aria-hidden="true" /></span>
                  <div className="flex-1">
                    <p className="font-semibold text-white">Invoice</p>
                    <p className="text-xs text-white/75">Event confirmation with the full bill, as a PDF</p>
                  </div>
                  <Link to={`/invoice/${encodeURIComponent(booking.id)}`} className="group flex items-center gap-1.5 rounded-full border border-[#c9a84c]/60 px-4 py-2 text-sm font-semibold text-[#f5c76a] hover:bg-[#c9a84c]/15">
                    View <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              )}

              {/* Actions */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.3, duration: 0.7, ease: EASE }}
                className="mt-5 grid gap-3 sm:grid-cols-2"
              >
                <Link
                  to={`/my-booking/${booking.id}`}
                  className="flex items-center justify-center rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  View Booking
                </Link>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(37,211,102,0.35)]"
                >
                  <WhatsAppIcon size={16} /> WhatsApp Support
                </a>
              </motion.div>

              {/* Rewards + Referral card */}
              {reward && (
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.5, duration: 0.6, ease: EASE }}
                  className="mt-5 overflow-hidden rounded-3xl border border-[#c9a84c]/30 bg-gradient-to-br from-[#fffaf0] to-[#fdf4f5]"
                >
                  {/* points earned banner */}
                  <div className="flex items-center gap-3 bg-gradient-to-r from-[#c9a84c]/20 to-transparent px-5 py-4 border-b border-[#c9a84c]/15">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#c9a84c]/20">
                      <Star size={18} fill="#c9a84c" stroke="none" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-black text-[#8a6010] uppercase tracking-widest">BOB Points on the way!</p>
                      <p className="font-black text-[#3d0a24] text-lg leading-tight">
                        +{reward.points} pts
                        <span className="ml-2 text-sm font-semibold text-[#5b2535]/60">after your celebration ({reward.total} in your account)</span>
                      </p>
                    </div>
                    {reward.repeatGuest && (
                      <span className="rounded-full bg-[#34d399]/20 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-[#2a7a4f]">
                        Repeat Guest ✓
                      </span>
                    )}
                  </div>

                  {/* refer & earn (needs the customer's own code) */}
                  {reward.code && (
                  <div className="px-5 py-4">
                    <p className="text-xs font-black text-[#3d0a24] mb-1 flex items-center gap-1.5">
                      <Gift size={12} className="text-[#c9a84c]" /> Refer &amp; Earn
                    </p>
                    <p className="text-[11px] text-[#5b2535]/70 mb-3 leading-relaxed">
                      Share your referral link. When a friend completes their first booking, you both earn BOB Points.
                    </p>
                    <button
                      type="button"
                      onClick={() => shareLink({
                        url: referralUrl(reward.code!),
                        referralCode: reward.code,
                        text: `🎬 Book a private theatre at BOB Talkies with my link — you get ${reward.friendPoints} BOB Points on your first celebration!`,
                      })}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-black text-white transition-all hover:scale-[1.02]"
                      style={{ background: 'linear-gradient(135deg,#5c1535,#7b1535)' }}
                    >
                      <Share2 size={13} /> Share Referral Link
                    </button>
                  </div>
                  )}
                </motion.div>
              )}

              {/* Upsell */}
              <div className="mt-9">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#F5C76A]">Add more to your experience</p>
                <div className="flex flex-wrap gap-2">
                  {['Premium Decoration', 'Photographer', 'Surprise Cake', 'LED Name Board'].map((item, i) => (
                    <motion.div
                      key={item}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 1.5 + i * 0.08 }}
                      whileHover={{ y: -4 }}
                    >
                      <Link
                        to={`/my-booking/${booking.id}`}
                        className="block rounded-full border border-white/25 bg-white/5 px-4 py-2 text-center text-xs font-semibold text-white/90 transition-colors hover:bg-white/15"

                      >
                        + {item}
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}