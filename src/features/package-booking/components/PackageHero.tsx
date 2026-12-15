import { Check, Users } from 'lucide-react'
import type { Package } from '@/schemas/package'
import { formatINR } from '@/lib/utils/currency'
import { isWeekendDate, packagePriceOn } from '../package'

/** The package being booked: name, the price for the chosen day, and everything it includes. */
export function PackageHero({ pkg, date, compact = false }: { pkg: Package; date: string | null; compact?: boolean }) {
  const price = packagePriceOn(pkg, date)
  const samePrice = pkg.pricePaise === pkg.weekendPricePaise
  return (
    <section aria-label={`${pkg.name} package`} className="overflow-hidden rounded-[2rem] border border-[#f5d7a1]/40 bg-[linear-gradient(135deg,#5c1535,#7b1a52_60%,#8b1a3a)] text-white shadow-[0_14px_36px_rgba(0,0,0,0.35)]">
      <div className="flex flex-wrap items-end justify-between gap-4 p-5 md:p-6">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C76A]">{pkg.badge || 'Package'}</p>
          <h2 className="font-display text-2xl font-bold !text-white md:text-3xl">{pkg.name}</h2>
          {!compact && pkg.description && <p className="mt-1 max-w-xl text-sm text-white/75">{pkg.description}</p>}
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-bold text-[#F5C76A]">{formatINR(price)}</p>
          <p className="text-xs text-white/70">
            {samePrice ? 'every day' : date ? (isWeekendDate(date) ? 'weekend price' : 'weekday price') : `weekday · ${formatINR(pkg.weekendPricePaise)} weekend`}
            <span className="ml-1.5 inline-flex items-center gap-1"><Users size={12} aria-hidden="true" />{pkg.includedGuests} guests included</span>
            {pkg.overflow && pkg.overflow.maxGuests > pkg.includedGuests && (
              <span className="block">up to {pkg.overflow.maxGuests} · {formatINR(pkg.overflow.perGuestPaise)} per extra person</span>
            )}
          </p>
        </div>
      </div>
      {!compact && pkg.inclusions.length > 0 && (
        <ul className="grid gap-x-6 gap-y-1.5 border-t border-white/15 px-5 py-4 text-sm sm:grid-cols-2 md:px-6">
          {pkg.inclusions.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#F5C76A] text-[#3d0a24]"><Check size={10} strokeWidth={3} aria-hidden="true" /></span>
              <span className="text-white/90">{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
