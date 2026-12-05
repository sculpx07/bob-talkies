import { Link, useLocation, NavLink } from 'react-router-dom'
import { Ticket } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils/cn'
import { useWhatsappNumber } from '@/features/site/api'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

/** The bar is hidden inside the booking wizard, where the page has its own buttons at the bottom. */
export const showsMobileBottomBar = (pathname: string) =>
  !(pathname.startsWith('/book') && pathname !== '/book/success' && pathname !== '/book/failed')

export function MobileBottomBar() {
  const whatsappNumber = useWhatsappNumber()
  const location = useLocation()

  if (!showsMobileBottomBar(location.pathname)) return null

  const waMsg = encodeURIComponent(`Hi! I saw your website (${location.pathname}) and would like to know more about BOB Talkies.`)
  const waLink = `https://wa.me/${whatsappNumber}?text=${waMsg}`

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-bg-elevated/95 backdrop-blur-md border-t border-border-subtle px-4 py-3 safe-area-bottom">
      <div className="flex gap-2 max-w-sm mx-auto">
        <Button asChild fullWidth size="lg">
          <Link to="/" state={{ highlightPlan: true }}>
            Book Now
          </Link>
        </Button>
        <NavLink
          to="/my-booking"
          className={({ isActive }) => cn(
            'flex flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-2 text-[10px] font-black transition-colors shrink-0',
            isActive ? 'bg-[#5c1535] text-white' : 'bg-[#f6e6ef] text-[#8b1a3a]'
          )}
          aria-label="My Bookings"
        >
          <Ticket size={16} />
          <span>My Bookings</span>
        </NavLink>
        <Button
          asChild
          variant="whatsapp"
          size="lg"
          className="shrink-0"
        >
          <a href={waLink} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
            <WhatsAppIcon size={18} aria-hidden="true" />
          </a>
        </Button>
      </div>
    </div>
  )
}
