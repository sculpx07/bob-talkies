import { Link, useLocation } from 'react-router-dom'
import { Film, Home, Search, ArrowRight, PartyPopper, Ticket, Phone } from 'lucide-react'
import { Seo } from '@/components/seo/Seo'
import { Button } from '@/components/ui/Button'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { useWhatsappNumber } from '@/features/site/api'

/** Where an unknown address most likely meant to go, by its first part. */
function suggestion(pathname: string): { label: string; to: string; text: string } | null {
  if (pathname.startsWith('/theatres/')) return { label: 'See all theatres', to: '/theatres', text: 'That theatre may have been renamed or is not open for bookings right now.' }
  if (pathname.startsWith('/celebrations/')) return { label: 'See all celebrations', to: '/celebrations', text: 'That celebration page may have moved.' }
  if (pathname.startsWith('/entertainment/')) return { label: 'See all entertainment', to: '/entertainment', text: 'That page may have moved.' }
  if (pathname.startsWith('/blog/')) return { label: 'Read the blog', to: '/blog', text: 'That article may have moved or been taken down.' }
  if (pathname.startsWith('/book')) return { label: 'Start a booking', to: '/', text: 'Pick an occasion, guests and a date to see what is free.' }
  return null
}

const LINKS = [
  { label: 'Our Theatres', to: '/theatres', icon: Search },
  { label: 'Celebrations', to: '/celebrations', icon: PartyPopper },
  { label: 'Offers', to: '/offers', icon: Ticket },
  { label: 'Contact', to: '/contact', icon: Phone },
]

export default function NotFoundPage() {
  const { pathname } = useLocation()
  const whatsappNumber = useWhatsappNumber()
  const hint = suggestion(pathname)
  const waLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi! I was looking for ${pathname} on your website and couldn't find it.`)}`

  return (
    <>
      <Seo title="Page Not Found | BOB Talkies" description="The page you are looking for doesn't exist." noindex />
      <main className="min-h-screen flex items-center justify-center px-4 pt-28 pb-16">
        <div className="text-center max-w-lg">
          <div className="relative inline-block mb-8">
            <Film size={80} className="text-gold-500 opacity-20 mx-auto" />
            <span className="absolute inset-0 flex items-center justify-center font-display font-bold text-6xl text-gold-400">404</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl text-text-primary mb-3">Scene Not Found</h1>
          <p className="text-text-secondary mb-6 leading-relaxed">
            Looks like this reel got lost in the projection booth. The page you're looking for doesn't exist or has moved.
          </p>

          {hint && (
            <div className="mb-6 rounded-card border border-gold-500/30 bg-gold-500/10 px-4 py-3 text-sm text-text-secondary">
              {hint.text}{' '}
              <Link to={hint.to} className="inline-flex items-center gap-1 font-semibold text-gold-400 hover:text-gold-500">
                {hint.label} <ArrowRight size={14} />
              </Link>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg">
              <Link to="/" state={{ highlightPlan: true }}>
                <Home size={18} />
                Book a Theatre
              </Link>
            </Button>
            <Button asChild variant="whatsapp" size="lg">
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={18} />
                Ask us on WhatsApp
              </a>
            </Button>
          </div>

          <div className="mt-8 pt-8 border-t border-border-subtle">
            <p className="text-text-muted text-sm mb-4">Or head to</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LINKS.map(({ label, to, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex flex-col items-center gap-1.5 rounded-card border border-border-subtle px-3 py-3 text-sm text-text-secondary transition-colors hover:border-gold-500/50 hover:text-gold-400"
                >
                  <Icon size={18} />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
