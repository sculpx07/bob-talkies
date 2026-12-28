import type { LucideIcon } from 'lucide-react'
import {
  BarChart3, CalendarClock, MessageSquareQuote, ReceiptIndianRupee, Star, Package, CalendarDays, Clapperboard, Gift, ShoppingCart, LayoutDashboard, LayoutTemplate, Megaphone, Newspaper, ScrollText, Send, Settings, ShieldCheck, Sparkles, TicketPercent, Users, UserRound, UtensilsCrossed,
} from 'lucide-react'
import { PERMISSIONS as P, type Permission } from '@/admin/types/permissions'
import { LOGO_URL } from '@/lib/brand'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  /** any one of these shows the item and opens its page */
  anyOf: Permission[]
  /** hidden while leads are worked on in Sculpx CRM (Settings → CRM, sync on) */
  hideWhenCrmManaged?: boolean
  /** shown on the placeholder page until the module is built */
  description: string
}

export interface NavSection {
  title?: string
  items: NavItem[]
}

/** Sidebar navigation. Routes are generated from it too (src/admin/router.tsx). */
export const NAV_SECTIONS: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', path: '/', icon: LayoutDashboard, anyOf: [P.DASHBOARD_VIEW], description: "Today's bookings, open leads and follow-ups." },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Bookings', path: '/bookings', icon: CalendarDays, anyOf: [P.BOOKINGS_VIEW], description: 'Day board, booking list, manual bookings, payments, reschedules and cancellations.' },
      { label: 'Abandoned bookings', path: '/abandoned-bookings', icon: ShoppingCart, anyOf: [P.ABANDONED_VIEW], description: 'Website booking forms left unfinished, with filters and CSV export.' },
      { label: 'Broadcasts', path: '/broadcasts', icon: Send, anyOf: [P.BROADCASTS_VIEW], description: 'WhatsApp and email messages to groups of customers, with delivery status.' },
      { label: 'Leads', path: '/leads', icon: UserRound, anyOf: [P.LEADS_VIEW], hideWhenCrmManaged: true, description: 'Enquiries from the website and phone, follow-ups and conversions.' },
      { label: 'BOB Points', path: '/rewards', icon: Star, anyOf: [P.REWARDS_VIEW], description: 'Customer points, referrals and every change to points.' },
      { label: 'Payments', path: '/payments', icon: ReceiptIndianRupee, anyOf: [P.PAYMENTS_VIEW], description: 'Money received, refunds and what is waiting to be refunded.' },
      { label: 'Reports', path: '/reports', icon: BarChart3, anyOf: [P.REPORTS_VIEW, P.MARKETING_VIEW], description: 'Revenue, collections, occupancy, add-ons, offers and leads, with CSV export.' },
    ],
  },
  {
    title: 'Catalogue',
    items: [
      { label: 'Theatres', path: '/theatres', icon: Clapperboard, anyOf: [P.THEATRES_VIEW], description: 'Theatres, pricing, capacity and photos.' },
      { label: 'Slots & calendar', path: '/slots', icon: CalendarClock, anyOf: [P.SLOTS_VIEW], description: 'Daily slots, blocked dates and special dates.' },
      { label: 'Add-ons & cakes', path: '/addons', icon: Gift, anyOf: [P.ADDONS_VIEW], description: 'Cakes and their sizes, effects, decor, flowers, gifts, photography.' },
      { label: 'Food menu', path: '/food', icon: UtensilsCrossed, anyOf: [P.FOOD_VIEW], description: 'Food and drinks customers can add to a booking.' },
      { label: 'Offers', path: '/offers', icon: TicketPercent, anyOf: [P.OFFERS_VIEW], description: 'Coupon codes, rules and a preview tool.' },
      { label: 'Campaigns', path: '/campaigns', icon: Megaphone, anyOf: [P.CAMPAIGNS_VIEW], description: 'Landing pages for ads (with A/B versions) and a phone number per campaign.' },
      { label: 'Packages', path: '/packages', icon: Package, anyOf: [P.PACKAGES_VIEW], description: 'Celebration packages on the website.' },
      { label: 'Reviews', path: '/reviews', icon: MessageSquareQuote, anyOf: [P.REVIEWS_VIEW], description: 'Customer testimonials on the website.' },
      { label: 'Website content', path: '/content', icon: LayoutTemplate, anyOf: [P.CONTENT_VIEW], description: 'Celebrations menu and pages, Instagram reels on the home page, and the Gallery page.' },
      { label: 'Blog', path: '/blog', icon: Newspaper, anyOf: [P.BLOG_VIEW], description: 'Articles on the website blog, with their search-result title and description.' },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings, anyOf: [P.SETTINGS_VIEW], description: 'GST, advance payment, decoration price, slot hold and contact details.' },
      { label: 'Staff', path: '/staff', icon: Users, anyOf: [P.STAFF_VIEW], description: 'Admin accounts.' },
      { label: 'Roles & permissions', path: '/roles', icon: ShieldCheck, anyOf: [P.ROLES_VIEW], description: 'Roles and what each one can do.' },
      { label: 'Audit log', path: '/audit', icon: ScrollText, anyOf: [P.AUDIT_VIEW], description: 'Who did what and when.' },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items)

/** Brand mark used in the sidebar and on the login page. */
export const BRAND = { name: 'BOB Talkies', product: 'Admin', logo: LOGO_URL, icon: Sparkles }
