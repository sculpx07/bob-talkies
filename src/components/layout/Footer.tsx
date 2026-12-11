import { Link } from 'react-router-dom'
import { Phone, MapPin, Film, CalendarDays, Clapperboard, Headphones, PartyPopper } from 'lucide-react'
import { useCallNumbers, useContact, useWhatsappNumber } from '@/features/site/api'
import { occasionPath, useTheatres, useOccasionsOfKind } from '@/features/catalog/api'
import type { Celebration } from '@/schemas/content'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { InstagramIcon } from '@/components/icons/InstagramIcon'
import { FacebookIcon } from '@/components/icons/FacebookIcon'
import { YoutubeIcon } from '@/components/icons/YoutubeIcon'
import { useConsent } from '@/app/providers/ConsentProvider'
import { GoogleRatingBadge } from '@/components/ui/GoogleRatingBadge'
import { LOGO_URL } from '@/lib/brand'

const BOOKING_LINKS = [
  { label: 'Book Now', to: '/book' },
  { label: 'Special Packages & Pricing', to: '/packages' },
  { label: 'Current Offers', to: '/offers' },
  { label: 'My Booking', to: '/my-booking' },
]

const SUPPORT_LINKS = [
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Corporate & Groups', to: '/vibe-hall' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Check-in Instructions', to: '/checkin' },
  { label: 'Refund Policy', to: '/refund-policy' },
  { label: 'Blog', to: '/blog' },
  { label: 'Locations', to: '/locations' },
]

const LEGAL_LINKS = [
  { label: 'Terms & Conditions', to: '/terms' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Refund Policy', to: '/refund-policy' },
]

function NavColumn({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[#c9a84c] mb-3">{icon}</div>
      <h3 className="text-white font-bold text-base uppercase tracking-wider mb-2">{title}</h3>
      <div className="w-8 h-0.5 bg-[#c9a84c] mb-4 rounded-full" />
      {children}
    </div>
  )
}

/** Links to occasions in two columns with a divider (Celebrations / Entertainment). */
function FooterOccasionColumns({ items }: { items: Celebration[] }) {
  const half = Math.ceil(items.length / 2)
  const column = (list: Celebration[]) => (
    <ul className="space-y-2.5">
      {list.map((c) => (
        <li key={c.slug}>
          <Link to={occasionPath(c)} className="text-sm text-white/55 hover:text-white transition-colors capitalize">
            {c.label}
          </Link>
        </li>
      ))}
    </ul>
  )
  return (
    <div className="flex justify-center">
      <div className="grid grid-cols-[auto_1px_auto] gap-x-8 w-fit">
        {column(items.slice(0, half))}
        <div className="bg-white/10" />
        {column(items.slice(half))}
      </div>
    </div>
  )
}

export function Footer() {
  const whatsappNumber = useWhatsappNumber()
  const calls = useCallNumbers()
  const contact = useContact()
  const { openPreferences } = useConsent()
  const { data: theatres = [] } = useTheatres()
  const theatreLinks = theatres.map((t) => ({ label: t.name, to: `/theatres/${t.slug}` }))
  const celebrations = useOccasionsOfKind('celebration')
  const entertainment = useOccasionsOfKind('entertainment')
  const socials = [
    { icon: <InstagramIcon size={16} />, href: contact.instagramUrl, label: 'Instagram' },
    { icon: <FacebookIcon size={16} />, href: contact.facebookUrl, label: 'Facebook' },
    { icon: <YoutubeIcon size={16} />, href: contact.youtubeUrl, label: 'YouTube' },
  ].filter((s) => s.href)
  const year = new Date().getFullYear()
  const waLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi! I'd like to know more about BOB Talkies.")}`

  return (
    <footer className="bg-[#0a0710] border-t border-white/10 pt-14 pb-6">
      <div className="max-w-7xl mx-auto px-6">

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-10 mb-10">

          {/* Brand column */}
          <div className="flex flex-col gap-5">
            <Link to="/">
              <img src={LOGO_URL} alt="BOB Talkies" className="h-14 w-auto" />
            </Link>
            <p className="text-white/55 text-sm leading-relaxed max-w-[200px]">
              Hyderabad's most loved private theatre experience for every celebration worth remembering.
            </p>
            <div className="space-y-2.5 text-sm text-white/55">
              {calls.map((call) => (
                <a key={call.href} href={call.href} className="flex items-center gap-2 hover:text-white transition-colors">
                  <Phone size={13} className="text-[#c9a84c] shrink-0" />
                  {call.display}{call.label && <span className="text-white/35">· {call.label}</span>}
                </a>
              ))}
              <a href={waLink} className="flex items-center gap-2 hover:text-white transition-colors" target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={13} className="text-[#c9a84c] shrink-0" />
                WhatsApp Us
              </a>
              {contact.address && (
                <div className="flex items-start gap-2">
                  <MapPin size={13} className="text-[#c9a84c] shrink-0 mt-0.5" />
                  <span>{contact.address}</span>
                </div>
              )}
            </div>
            <GoogleRatingBadge compact />
            {socials.length > 0 && (
              <div className="flex items-center gap-2">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    aria-label={s.label}
                    className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-white/50 hover:text-white hover:border-[#c9a84c]/60 transition-all"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Nav columns */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-8">

            {/* Our Theatres */}
            <NavColumn icon={<Film size={22} />} title="Our Theatres">
              <ul className="space-y-2.5">
                {theatreLinks.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-white/55 hover:text-white transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </NavColumn>

            {/* Booking */}
            <NavColumn icon={<CalendarDays size={22} />} title="Booking">
              <ul className="space-y-2.5">
                {BOOKING_LINKS.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-white/55 hover:text-white transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </NavColumn>

            {/* Celebrations card — spans 2 cols */}
            <div className="col-span-2">
              <div
                className="rounded-xl border border-[#c9a84c]/40 bg-white/[0.03] p-5 h-full"
                style={{ boxShadow: '0 0 30px rgba(201,168,76,0.12)' }}
              >
                {/* Header */}
                <div className="flex flex-col items-center mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <PartyPopper size={18} className="text-[#c9a84c]" />
                    <h3 className="text-white font-bold text-base uppercase tracking-wider">Celebrations</h3>
                  </div>
                  <div className="w-8 h-0.5 bg-[#c9a84c] rounded-full" />
                </div>
                <FooterOccasionColumns items={celebrations} />
                {entertainment.length > 0 && (
                  <>
                    <div className="flex flex-col items-center mt-6 mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Clapperboard size={18} className="text-[#c9a84c]" />
                        <h3 className="text-white font-bold text-base uppercase tracking-wider">Entertainment</h3>
                      </div>
                      <div className="w-8 h-0.5 bg-[#c9a84c] rounded-full" />
                    </div>
                    <FooterOccasionColumns items={entertainment} />
                  </>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Support row — full width below */}
        <div className="border-t border-white/8 pt-8 mb-8">
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            <div className="flex items-center gap-2 shrink-0">
              <Headphones size={18} className="text-[#c9a84c]" />
              <span className="text-white font-bold text-sm uppercase tracking-wider">Support</span>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {SUPPORT_LINKS.map((l) => (
                <Link key={l.to} to={l.to} className="text-sm text-white/55 hover:text-white transition-colors">
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/8 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <p>
            <a href="/admin/login" rel="nofollow" aria-label="Staff login" className="cursor-text text-inherit no-underline">©</a>
            {' '}{year} BOB Talkies. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="hover:text-white transition-colors">
                {l.label}
              </Link>
            ))}
            <button type="button" onClick={openPreferences} className="hover:text-white transition-colors">
              Cookie settings
            </button>
          </div>
        </div>

      </div>
    </footer>
  )
}
