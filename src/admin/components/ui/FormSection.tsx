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

/**
 * A step of a long form, on a vertical rail like the New booking page: a numbered bubble (counted by CSS),
 * the title and description, then the fields on a soft panel. Soft borderless fields.
 */
export function FormSection({ title, description, children, className }: {
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  className?: string
}) {
  const look = (typeof title === 'string' && LOOK[title]) || { icon: <Settings2 />, tone: 'violet' as SoftTone }
  return (
    <section className={cn('relative pl-14 [counter-increment:formstep] sm:pl-16', className)}>
      <span aria-hidden="true" className="absolute bottom-[-1.5rem] left-[1.15rem] top-11 w-px border-l-2 border-dashed border-violet-200 dark:border-white/10 sm:left-5 [section:last-of-type_&]:hidden" />
      <span
        aria-hidden="true"
        className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,#7c3aed,#4f46e5)] font-display text-sm font-bold text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.7)] ring-4 ring-[#F6F7FB] after:content-[counter(formstep)] dark:ring-[#090b16]"
      />
      <div className="mb-3 flex min-h-10 items-center gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px]', SOFT_TONES[look.tone])}>{look.icon}</span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-[#0f172b] dark:text-white">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-[#62748e] dark:text-slate-400">{description}</p>}
        </div>
      </div>
      <div
        className={cn(
          'relative isolate grid content-start gap-x-5 gap-y-6 overflow-hidden rounded-[32px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_18px_44px_-24px_rgba(20,19,24,0.22)] dark:bg-[#12172a] dark:shadow-none sm:grid-cols-2 sm:p-8',
          // fields: a faint tint with a hairline, lighting up violet when focused
          '[&_.field]:rounded-2xl [&_.field]:border-0 [&_.field]:bg-zinc-50 [&_.field]:shadow-none [&_.field]:ring-1 [&_.field]:ring-zinc-200/80 [&_.field]:transition-all',
          '[&_.field:focus]:bg-white [&_.field:focus]:ring-2 [&_.field:focus]:ring-violet-400/70 [&_.field:focus]:shadow-[0_8px_22px_-10px_rgba(124,58,237,0.45)]',
          'dark:[&_.field]:bg-[#181e34] dark:[&_.field]:ring-white/5 dark:[&_.field:focus]:bg-[#1d2440] dark:[&_.field:focus]:ring-violet-400/60 dark:[&_.field]:text-white',
          '[&_label]:text-[13px] [&_label]:font-semibold [&_label]:text-slate-700 dark:[&_label]:text-slate-200',
          '[&_p.text-xs]:leading-relaxed',
        )}
      >
        {/* a soft wash of the section colour in the corner */}
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 -z-10 h-44 w-44 rounded-full bg-violet-200/50 blur-3xl dark:bg-violet-500/10" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-violet-300/70 to-transparent dark:via-violet-400/30" />
        {children}
      </div>
    </section>
  )
}

/** Makes a field span both columns inside a FormSection. */
export const FullWidth = ({ children }: { children: ReactNode }) => <div className="sm:col-span-2">{children}</div>
