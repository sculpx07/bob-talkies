import { useLocation } from 'react-router-dom'
import { useWhatsappNumber } from '@/features/site/api'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { cn } from '@/lib/utils/cn'
import { showsMobileBottomBar } from './MobileBottomBar'

/**
 * Floating WhatsApp button. On phones the bottom bar already carries a WhatsApp button, so the
 * floating one shows there only where that bar is hidden (the booking wizard).
 */
export function WhatsAppFab() {
  const whatsappNumber = useWhatsappNumber()
  const location = useLocation()
  const pageMsg = encodeURIComponent(
    `Hi! I'm on the ${location.pathname === '/' ? 'homepage' : location.pathname} page and would like to know more about BOB Talkies.`,
  )
  const waLink = `https://wa.me/${whatsappNumber}?text=${pageMsg}`
  const onPhones = !showsMobileBottomBar(location.pathname)

  return (
    <a
      href={waLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className={cn(
        'fixed right-4 z-30 items-center justify-center w-14 h-14 bg-[#25D366] rounded-full shadow-lg hover:scale-110 hover:shadow-xl transition-all duration-200 group md:flex md:bottom-6 md:right-6',
        // in the booking wizard, sit above its sticky "Continue" bar on phones
        onPhones ? 'flex bottom-28' : 'hidden',
      )}
    >
      <WhatsAppIcon size={28} className="text-white" />
      <span className="absolute right-16 bg-bg-elevated border border-border-subtle text-text-primary text-xs px-3 py-1.5 rounded-pill whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-lg">
        Chat on WhatsApp
      </span>
    </a>
  )
}
