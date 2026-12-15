import type { ReactNode } from 'react'
import {
  Banknote, CalendarClock, FileText, Gauge, Gift, Info, LayoutGrid, Link2, MonitorSpeaker, Percent, Phone, ScrollText, Search, Settings2, ShieldCheck, Sparkles, Star, Tags, TicketPercent, Type, Users, Wallet,
} from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { SOFT_TONES, type SoftTone } from './SoftCard'

const LOOK: Record<string, { icon: ReactNode; tone: SoftTone }> = {
  Basics: { icon: <Info />, tone: 'violet' },
  Capacity: { icon: <Users />, tone: 'sky' },
  Pricing: { icon: <Banknote />, tone: 'emerald' },
  'Advance payment': { icon: <Wallet />, tone: 'amber' },
  'Screen & sound': { icon: <MonitorSpeaker />, tone: 'fuchsia' },
  Features: { icon: <Sparkles />, tone: 'rose' },
  SEO: { icon: <Search />, tone: 'orange' },
  Display: { icon: <LayoutGrid />, tone: 'sky' },
  Schedule: { icon: <CalendarClock />, tone: 'violet' },
  Limits: { icon: <Gauge />, tone: 'amber' },
  Tags: { icon: <Tags />, tone: 'fuchsia' },
  'Code & text': { icon: <TicketPercent />, tone: 'violet' },
  Discount: { icon: <Percent />, tone: 'emerald' },
  'Who and when it applies': { icon: <Users />, tone: 'sky' },
  'Validity & limits': { icon: <CalendarClock />, tone: 'amber' },
  'Booking rules': { icon: <ShieldCheck />, tone: 'rose' },
  'BOB Points': { icon: <Gift />, tone: 'fuchsia' },
  'Regular customers': { icon: <Star />, tone: 'amber' },
  Availability: { icon: <CalendarClock />, tone: 'sky' },
  Contact: { icon: <Phone />, tone: 'emerald' },
  Texts: { icon: <Type />, tone: 'violet' },
  Article: { icon: <FileText />, tone: 'violet' },
  Post: { icon: <FileText />, tone: 'violet' },
  Page: { icon: <ScrollText />, tone: 'sky' },
  'Campaign link': { icon: <Link2 />, tone: 'orange' },
  'Search & sharing': { icon: <Search />, tone: 'orange' },
  'Search and sharing': { icon: <Search />, tone: 'orange' },
  'Homepage in search results': { icon: <Search />, tone: 'orange' },
}

/** floating white fields, soft violet shadow, violet ring on focus (dark: filled panels, no white frame) */
export const SOFT_FIELDS = [
  '[&_.field]:min-h-12 [&_.field]:rounded-2xl [&_.field]:border-0 [&_.field]:bg-white [&_.field]:text-slate-800 [&_.field]:shadow-[0_1px_2px_rgba(15,23,42,0.06),0_8px_20px_-10px_rgba(79,70,229,0.25)] [&_.field]:ring-0 [&_.field]:transition-shadow',
  '[&_.field:hover]:shadow-[0_1px_2px_rgba(15,23,42,0.06),0_10px_24px_-8px_rgba(79,70,229,0.4)] [&_.field:focus]:bg-white [&_.field:focus]:ring-2 [&_.field:focus]:ring-violet-500',
  'dark:[&_.field]:bg-[#181e34] dark:[&_.field]:text-white dark:[&_.field]:shadow-none dark:[&_.field:focus]:bg-[#1d2440]',
  '[&_label]:text-xs [&_label]:font-semibold [&_label]:text-violet-700 dark:[&_label]:text-violet-300',
].join(' ')

/**
 * A step of a long form, same look as New booking: an animated numbered circle (counted by CSS), the title and
 * description, then the fields open on the page, no box. Floating white fields.
 */
/** quiet filled fields for the card variant: soft grey well, no shadow, violet ring on focus */
export const CARD_FIELDS = [
  '[&_.field]:min-h-12 [&_.field]:rounded-xl [&_.field]:border-0 [&_.field]:bg-zinc-50 [&_.field]:text-slate-800 [&_.field]:shadow-none [&_.field]:ring-0 [&_.field]:transition-colors',
  '[&_.field:hover]:bg-zinc-100/80 [&_.field:hover]:shadow-none [&_.field:focus]:bg-white [&_.field:focus]:ring-2 [&_.field:focus]:ring-violet-500',
  'dark:[&_.field]:bg-[#181e34] dark:[&_.field]:text-white dark:[&_.field:hover]:bg-[#1d2440] dark:[&_.field:focus]:bg-[#1d2440]',
  '[&_.date-trigger]:!h-12 [&_.date-trigger]:!w-full [&_.date-trigger]:!rounded-xl [&_.date-trigger]:!border-0 [&_.date-trigger]:!bg-zinc-50 [&_.date-trigger:hover]:!bg-zinc-100/80 dark:[&_.date-trigger]:!bg-[#181e34] dark:[&_.date-trigger:hover]:!bg-[#1d2440]',
  '[&_label]:text-[13px] [&_label]:font-medium [&_label]:text-slate-600 dark:[&_label]:text-slate-300',
].join(' ')

export function FormSection({ title, description, children, className, variant = 'card' }: {
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  className?: string
  /** 'steps' = numbered steps on the page; 'card' = each section is its own white card */
  variant?: 'steps' | 'card'
}) {
  const look = (typeof title === 'string' && LOOK[title]) || { icon: <Settings2 />, tone: 'violet' as SoftTone }
  if (variant === 'card') {
    return (
      <section className={cn('rounded-[28px] bg-white shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none', className)}>
        <header className="flex items-center gap-4 border-b border-zinc-100 px-6 py-5 dark:border-white/[0.06] sm:px-8">
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px]', SOFT_TONES[look.tone])}>{look.icon}</span>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold leading-tight text-slate-900 dark:text-white">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
        </header>
        <div className={cn('grid content-start gap-x-6 gap-y-6 p-6 sm:grid-cols-2 sm:p-8', CARD_FIELDS, '[&_p.text-xs]:leading-relaxed')}>
          {children}
        </div>
      </section>
    )
  }
  return (
    <section className={cn('[counter-increment:formstep]', className)}>
      <header className="mb-5 flex items-center gap-4">
        <span
          aria-hidden="true"
          className="animate-step-num flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(120deg,#7c3aed,#4f46e5,#ec4899,#7c3aed)] bg-[length:250%_100%] font-display text-base font-extrabold text-white shadow-[0_0_0_6px_rgba(124,58,237,0.14)] after:content-[counter(formstep)]"
        />
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px]', SOFT_TONES[look.tone])}>{look.icon}</span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>}
        </div>
      </header>
      <div
        className={cn(
          'grid content-start gap-x-5 gap-y-6 sm:grid-cols-2 sm:pl-[3.75rem]',
          SOFT_FIELDS,
          '[&_p.text-xs]:leading-relaxed',
        )}
      >
        {children}
      </div>
    </section>
  )
}

/** Makes a field span both columns inside a FormSection. */
export const FullWidth = ({ children }: { children: ReactNode }) => <div className="sm:col-span-2">{children}</div>
