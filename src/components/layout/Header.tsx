import { occasionPath, useMenuOccasions, useOffers, useTheatres, type OccasionKind } from '@/features/catalog/api'
import { useState, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X, ChevronDown, ArrowRight, Ticket, Bookmark, LogOut, Phone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { cn } from '@/lib/utils/cn'
import { useSavedPlan } from '@/features/booking/useSavedPlan'
import { useCustomerSession } from '@/features/auth/session'
import { useLogout } from '@/features/auth/useLogout'
import { useClubBenefits } from '@/features/rewards/benefits'
import { useCallNumber, useSiteConfig, useWhatsappNumber } from '@/features/site/api'
import { PROMO_STRIP_HEIGHT, usePromoStrip } from '@/features/site/promo'
import { OPEN_SAVED_EVENT } from '@/components/layout/SavedDrawer'
import { LOGO_URL } from '@/lib/brand'

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Our Theatres', to: '/theatres' },
  { label: 'Celebrations', to: '/celebrations', mega: 'celebration' as OccasionKind },
  { label: 'Personalise', to: '/personalise' },
  { label: 'Rewards', to: '/rewards' },
  { label: 'Gallery', to: '/gallery' },
]

/** Until BOB Points are switched on (Admin → Settings), Rewards would only say "coming soon": link the offers instead. */
function useNavLinks() {
  const { enabled: rewardsOn } = useClubBenefits()
  return NAV_LINKS.map((l) => (l.to === '/rewards' && !rewardsOn ? { label: 'Offers', to: '/offers' } : l))
}

/** Polished contact strip above the main nav */
function TopContactBar() {
  const call = useCallNumber()
  const whatsappNumber = useWhatsappNumber()
  const waLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi! I'd like to know more about BOB Talkies.")}`
  // every message comes from the admin panel; one with no data behind it is left out
  const { data: site } = useSiteConfig()
  const { data: theatres } = useTheatres()
  const { data: offers } = useOffers()
  const rating = site?.reviews
  // "…, Kukatpally, Hyderabad 500085" → "Kukatpally, Hyderabad"
  const area = site?.contact.address.replace(/\s*\d{6}\s*$/, '').split(',').map((part) => part.trim()).filter(Boolean).slice(-2).join(', ')
  const hours = site?.contact.openingHours
  // live coupons from Admin → Offers: active and inside their dates
  const now = Date.now()
  const couponItems = (offers ?? [])
    .filter((o) => o.isActive && o.code && Date.parse(o.validFrom) <= now && now <= Date.parse(o.validUntil) + 86_400_000)
    .map((o) => {
      const off = o.discountType === 'percent' ? `${o.discountValue}% OFF` : `₹${Math.round(o.discountValue / 100).toLocaleString('en-IN')} OFF`
      return { off, code: o.code }
    })
  const tickerItems = [
    site?.seo?.homeTitle && `✦ ${site.seo.homeTitle}`,
    theatres?.length && `🎬 ${theatres.length} Exclusive Private Theatres`,
    area && `📍 ${area}`,
    rating?.googleRating && `⭐ ${rating.googleRating.toFixed(1)} Google Rating${rating.googleReviewCount ? ` · ${rating.googleReviewCount.toLocaleString('en-IN')} Reviews` : ''}`,
    ...couponItems,
    hours && `🕐 Open ${hours}`,
  ].filter((item): item is string | { off: string; code: string } => Boolean(item))
  return (
    <div className="hidden md:block overflow-hidden" style={{ background: 'linear-gradient(90deg,#1a0025 0%,#3a0845 50%,#1a0025 100%)' }}>
      <style>{`
        @keyframes ticker { 0% { transform: translateX(0) } 100% { transform: translateX(-50%) } }
        .top-ticker { animation: ticker 28s linear infinite; }
        .top-ticker:hover { animation-play-state: paused; }
        @keyframes coupon-shine { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }
        @keyframes coupon-wiggle { 0%, 70%, 100% { transform: rotate(0) scale(1) } 75% { transform: rotate(-14deg) scale(1.2) } 85% { transform: rotate(12deg) scale(1.2) } 95% { transform: rotate(-6deg) } }
        @keyframes coupon-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(245,199,106,0) } 50% { box-shadow: 0 0 14px 2px rgba(245,199,106,0.45) } }
        .coupon-off { background: linear-gradient(100deg,#f5c76a 20%,#fff6d8 45%,#f5c76a 70%); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: coupon-shine 2.6s linear infinite; }
        .coupon-icon { display: inline-block; animation: coupon-wiggle 2.6s ease-in-out infinite; }
        .coupon-code { animation: coupon-glow 2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .coupon-off, .coupon-icon, .coupon-code { animation: none } .coupon-off { color: #f5c76a } }
      `}</style>
      <div className="flex items-center h-12">
        {/* Scrolling ticker */}
        <div className="flex-1 overflow-hidden" style={{ maskImage: 'linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)' }}>
          {/* two identical halves, each wide enough to fill the bar, so sliding by exactly half loops with no gap or jump */}
          <div className="top-ticker flex w-max items-center whitespace-nowrap" style={{ animationDuration: `${Math.max(60, tickerItems.length * 3 * 9)}s` }}>
            {[...Array(2)].map((_, ri) => (
              <span key={ri} className="flex shrink-0 items-center">
                {[...Array(3)].flatMap(() => tickerItems).map((item, i) => (
                  <span key={i} className="flex items-center">
                    {typeof item === 'string' ? (
                      <span className="px-10 text-xs font-semibold tracking-widest text-[#e8d5a3]">{item}</span>
                    ) : (
                      <span className="flex items-center gap-2.5 px-10 text-xs font-bold tracking-widest">
                        <span className="coupon-icon">🎟️</span>
                        <span className="coupon-off">{item.off}</span>
                        <span className="text-[#e8d5a3]/80">· Use code</span>
                        <span className="coupon-code rounded-full border border-dashed border-[#f5c76a]/70 bg-[#f5c76a]/10 px-3 py-0.5 text-[#f5c76a]">{item.code}</span>
                      </span>
                    )}
                    <span className="text-[#c9a84c] text-[8px]">◆</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
        {/* Contact pills */}
        <div className="flex items-center gap-3 px-6 shrink-0" style={{ borderLeft: '1px solid rgba(201,168,76,0.3)' }}>
          <a href={call.href} aria-label={`Call ${call.display}`}
            className="flex items-center gap-2.5 rounded-full px-5 py-1.5 text-sm font-black text-[#1a0025] transition-all hover:scale-105"
            style={{ background: 'linear-gradient(135deg,#f5d7a1,#c9933a)', boxShadow: '0 2px 12px rgba(201,168,76,0.4)' }}>
            <Phone size={13} />{call.display}
          </a>
          <a href={waLink} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"
            className="flex items-center gap-2.5 rounded-full px-5 py-1.5 text-sm font-black text-white transition-all hover:scale-105"
            style={{ background: 'linear-gradient(135deg,#25D366,#128C4A)', boxShadow: '0 2px 12px rgba(37,211,102,0.35)' }}>
            <WhatsAppIcon size={13} />WhatsApp
          </a>
        </div>
      </div>
    </div>
  )
}

function MyBookingsLink({ navText, heroDark }: { navText: string; heroDark: boolean }) {
  return (
    <Link
      to="/my-booking"
      className={cn(
        'hidden sm:flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition-all',
        heroDark
          ? 'border-white/30 text-white hover:bg-white/10'
          : 'border-[#5c1535]/25 text-[#5c1535] hover:bg-[#5c1535]/5',
      )}
    >
      <Ticket size={14} />
      My Bookings
    </Link>
  )
}

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const navLinks = useNavLinks()
  // with the offer strip on, the header starts below it and slides up to the top as the page scrolls
  const promo = usePromoStrip()
  const [stripOffset, setStripOffset] = useState(PROMO_STRIP_HEIGHT)
  const [mobileOpen, setMobileOpen] = useState(false)
  // the open dropdown: Celebrations or Entertainment
  const [megaOpen, setMegaOpen] = useState<OccasionKind | null>(null)
  const megaRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const { plan: savedPlan } = useSavedPlan()
  const signedIn = Boolean(useCustomerSession()?.token)
  const logout = useLogout()
  // Celebrations menu, managed in Admin → Website content
  // (and the Entertainment menu)
  const toLinks = (list: ReturnType<typeof useMenuOccasions>) => list.map((o) => ({ label: o.label, to: occasionPath(o), emoji: o.emoji }))
  const megaLinks = { celebration: toLinks(useMenuOccasions('celebration')), entertainment: toLinks(useMenuOccasions('entertainment')) }

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10)
      setStripOffset(Math.max(0, PROMO_STRIP_HEIGHT - window.scrollY))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // over the dark hero video (home page, before scrolling) the menu turns white so it stays readable
  const heroDark = true // whole site is dark purple, nav is always white
  const navText = 'text-white'
  const navLine = 'after:bg-white'

  useEffect(() => {
    setMobileOpen(false)
    setMegaOpen(null)
  }, [location.pathname])

  // close the Celebrations dropdown when the visitor clicks/taps anywhere outside it, or presses Escape
  useEffect(() => {
    if (!megaOpen) return
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (!megaRef.current?.contains(e.target as Node)) setMegaOpen(null)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMegaOpen(null) }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [megaOpen])


  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-40 transition-[background-color,box-shadow] duration-300',
        scrolled
          ? 'shadow-[0_4px_24px_rgba(0,0,0,0.5)]'
          : 'bg-transparent',
      )}
      style={
        scrolled
          ? { background: 'linear-gradient(180deg, #130020 0%, #1e0030 100%)', ...(promo ? { top: stripOffset } : {}) }
          : promo ? { top: stripOffset } : undefined
      }
    >
      <TopContactBar />
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="shrink-0 justify-self-start" aria-label="BOB Talkies home">
            <img src={LOGO_URL} alt="BOB Talkies" className="h-16 md:h-20 w-auto" />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main navigation">
            {navLinks.map((link) =>
              link.mega ? (
                <div key={link.label} ref={megaOpen === link.mega ? megaRef : undefined} className="relative">
                  <button
                    className={cn(
                      'flex items-center gap-1 px-1.5 xl:px-2.5 py-2 text-[13px] xl:text-sm font-medium leading-6 whitespace-nowrap', navText,
                      'relative after:absolute after:left-1.5 after:right-1.5 xl:after:left-2.5 xl:after:right-2.5 after:bottom-0 after:h-[2px] after:rounded-full', navLine, 'after:origin-right after:scale-x-0 after:transition-transform after:duration-500 after:ease-in-out hover:after:origin-left hover:after:scale-x-100',
                    )}
                    onClick={() => setMegaOpen(megaOpen === link.mega ? null : link.mega)}
                    aria-expanded={megaOpen === link.mega}
                    aria-haspopup="true"
                  >
                    {link.label}
                    <ChevronDown size={14} className={cn('transition-transform', megaOpen === link.mega && 'rotate-180')} />
                  </button>
                  <AnimatePresence>
                    {megaOpen === link.mega && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.97 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute left-1/2 top-full z-50 mt-2 w-[400px] -translate-x-1/2 origin-top overflow-hidden rounded-2xl bg-white shadow-[0_26px_60px_rgba(50,16,95,0.22)] ring-1 ring-[#f8dce4]"
                      >
                        <div className="flex items-center justify-between border-b border-[#f3e8f8] px-4 py-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#c9933a]">{link.label}</p>
                          <Link to={link.to} className="text-xs font-semibold text-[#8b1a3a] hover:underline">View all</Link>
                        </div>
                        <div className="grid grid-cols-2 gap-0.5 p-2">
                          {megaLinks[link.mega].map((o) => (
                            <Link
                              key={o.to}
                              to={o.to}
                              className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[#3b2a55] transition-colors hover:bg-[#fce8f0] hover:text-[#3d0a24]"
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#fce8f0] text-sm transition-transform duration-200 group-hover:scale-110 group-hover:bg-white">{o.emoji}</span>
                              <span className="truncate">{o.label}</span>
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <NavLink
                  key={link.label}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'px-1.5 xl:px-2.5 py-2 text-[13px] xl:text-sm font-medium leading-6 whitespace-nowrap', navText,
                      'relative after:absolute after:left-1.5 after:right-1.5 xl:after:left-2.5 xl:after:right-2.5 after:bottom-0 after:h-[2px] after:rounded-full', navLine, 'after:origin-right after:scale-x-0 after:transition-transform after:duration-500 after:ease-in-out hover:after:origin-left hover:after:scale-x-100',
                      isActive && 'after:scale-x-100 after:origin-left',
                      isActive && heroDark && '!text-[#f5d7a1] after:!bg-[#f5d7a1]',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ),
            )}
          </nav>

          {/* CTA + Mobile toggle */}
          <div className="flex items-center gap-2 justify-self-end lg:pl-3">
            {/* Animated Book Now CTA */}
            <Link
              to="/"
              state={{ highlightPlan: true }}
              className="group relative hidden sm:inline-flex items-center gap-2 overflow-hidden rounded-full px-6 py-2.5 text-sm font-black whitespace-nowrap transition-all duration-300 hover:scale-105 text-[#2a0e4f]"
              style={{
                background: 'linear-gradient(135deg,#f5d7a1 0%,#e0a94a 55%,#c9933a 100%)',
                boxShadow: '0 0 0 0 rgba(91,31,163,0.5)',
                animation: 'bob-btn-pulse 2.4s ease-in-out infinite',
              }}
            >
              <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-white/20 transition-all duration-700 group-hover:left-[130%]" />
              <span className="relative">Book Now</span>
              <ArrowRight size={14} className="relative transition-transform duration-300 group-hover:translate-x-1" />
            </Link>

            {/* My Bookings direct link */}
            <MyBookingsLink navText={navText} heroDark={heroDark} />

            {/* Saved plan quick-open — last */}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_SAVED_EVENT))}
              aria-label="Open saved plan"
              title={savedPlan ? 'You have a saved plan' : 'No saved plan yet'}
              className={cn(
                'hidden sm:flex items-center justify-center rounded-full w-9 h-9 transition-all duration-200 ring-1',
                savedPlan
                  ? 'bg-[#c9a84c]/20 text-[#c9933a] ring-[#c9a84c]/60 hover:bg-[#c9a84c]/35'
                  : heroDark
                    ? 'bg-white/10 text-white ring-white/30 hover:bg-white/20'
                    : 'bg-[#5c1535]/8 text-[#5c1535] ring-[#5c1535]/20 hover:bg-[#5c1535]/12',
              )}
            >
              <Bookmark size={17} strokeWidth={2.2} fill={savedPlan ? '#c9a84c' : 'none'} />
            </button>

            {signedIn && (
              <button
                type="button" onClick={logout} aria-label="Log out" title="Log out"
                className="hidden h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/30 transition-all duration-200 hover:bg-white/20 sm:flex"
              >
                <LogOut size={16} strokeWidth={2.2} />
              </button>
            )}

            <button
              className={cn('lg:hidden p-2 transition-colors', heroDark ? 'text-white' : 'text-[#5c1535] hover:text-[#8b1a3a]')}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-expanded={mobileOpen}
              aria-label="Toggle mobile menu"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-bg-elevated border-t border-border-subtle">
          <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    'px-4 py-3 rounded-xl text-sm font-medium transition-colors',
                    isActive ? 'text-gold-400 bg-gold-500/10' : 'text-text-secondary hover:text-gold-400',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/my-booking"
              className={({ isActive }) =>
                cn('px-4 py-3 rounded-xl text-sm font-medium transition-colors flex items-center gap-2',
                  isActive ? 'text-gold-400 bg-gold-500/10' : 'text-text-secondary hover:text-gold-400')
              }
            >
              <Ticket size={14} /> My Bookings
            </NavLink>
            {signedIn && (
              <button
                type="button" onClick={() => { setMobileOpen(false); logout() }}
                className="flex items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-medium text-text-secondary transition-colors hover:text-gold-400"
              >
                <LogOut size={14} /> Log out
              </button>
            )}
            <div className="pt-3 border-t border-border-subtle">
              <Button asChild fullWidth>
                <Link to="/" state={{ highlightPlan: true }}>Book Now</Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
