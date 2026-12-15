import { Link } from 'react-router-dom'
import { Seo } from '@/components/seo/Seo'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { PageShell, SectionHeader } from '@/components/layout/PageShell'
import { formatINR } from '@/lib/utils/currency'
import { Check, Users } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { usePackages } from '@/features/catalog/api'
import { packageBookingPath } from '@/features/package-booking/package'

// Visual tier styles — only colours, no text content
const TIER: Record<string, {
  heading: string
  border: string
  badge: string
  tierBadge: string
  check: string
  priceBg: string
  priceText: string
  glow?: string
}> = {
  silver: {
    heading:   'text-slate-800',
    border:    'border-slate-300',
    badge:     'bg-slate-200 text-slate-700',
    tierBadge: 'bg-slate-100 text-slate-600 border border-slate-300',
    check:     'text-slate-500',
    priceBg:   'bg-slate-50',
    priceText: 'text-slate-800',
  },
  gold: {
    heading:   'text-amber-800',
    border:    'border-amber-400',
    badge:     'bg-amber-500 text-white',
    tierBadge: 'bg-amber-50 text-amber-700 border border-amber-300',
    check:     'text-amber-600',
    priceBg:   'bg-amber-50',
    priceText: 'text-amber-800',
    glow:      '0 0 20px rgba(217,119,6,0.18)',
  },
  diamond: {
    heading:   'text-blue-800',
    border:    'border-blue-400',
    badge:     'bg-blue-600 text-white',
    tierBadge: 'bg-blue-50 text-blue-700 border border-blue-200',
    check:     'text-blue-600',
    priceBg:   'bg-blue-50',
    priceText: 'text-blue-800',
    glow:      '0 0 20px rgba(37,99,235,0.14)',
  },
  platinum: {
    heading:   'text-purple-900',
    border:    'border-purple-400',
    badge:     'bg-purple-700 text-white',
    tierBadge: 'bg-purple-50 text-purple-700 border border-purple-200',
    check:     'text-purple-600',
    priceBg:   'bg-purple-50',
    priceText: 'text-purple-900',
    glow:      '0 0 24px rgba(109,40,217,0.18)',
  },
  custom: {
    heading:   'text-rose-800',
    border:    'border-rose-400',
    badge:     'bg-rose-600 text-white',
    tierBadge: 'bg-rose-50 text-rose-700 border border-rose-200',
    check:     'text-rose-600',
    priceBg:   'bg-rose-50',
    priceText: 'text-rose-800',
  },
}

export default function PackagesPage() {
  // only packages the admin marked as available; sorted by admin's sortOrder (backend returns them sorted)
  const { data: rawPackages = [], isLoading } = usePackages()
  const packages = rawPackages.filter((p) => p.isAvailable)

  return (
    <>
      <Seo
        title="Packages & Pricing | BOB Talkies"
        description="Explore BOB Talkies private theatre packages. Find the perfect package for your celebration in Hyderabad."
        canonical="/packages"
      />
      <PageShell>
        <SectionHeader
          eyebrow="Special Packages & Pricing"
          title="Choose Your Experience"
          centered
          titleClassName="text-white"
        />

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-96 w-full" rounded="lg" />)}
          </div>
        ) : packages.length === 0 ? (
          <p className="text-center text-white/60 py-20">No packages available right now.</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {packages.map((pkg) => {
              const t = TIER[pkg.tier] ?? TIER.silver
              return (
                <PackageCard key={pkg.id} pkg={pkg} t={t} />
              )
            })}
          </div>
        )}
      </PageShell>
    </>
  )
}

function PackageCard({ pkg, t }: {
  pkg: {
    id: string; name: string; tier: string; badge?: string; description: string
    inclusions: string[]; includedGuests: number; pricePaise: number; weekendPricePaise: number
  }
  t: typeof TIER[string]
}) {
  return (
    <div
      className={cn('bg-white border-2 rounded-card p-6 flex flex-col', t.border)}
      style={t.glow ? { boxShadow: t.glow } : undefined}
    >
      {/* Tier + badge row — from admin */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize', t.tierBadge)}>
          {pkg.tier}
        </span>
        {pkg.badge && (
          <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', t.badge)}>
            {pkg.badge}
          </span>
        )}
      </div>

      {/* Name & description — from admin */}
      <h2 className={cn('font-display text-2xl font-bold mb-1', t.heading)}>{pkg.name}</h2>
      {pkg.description && (
        <p className="text-slate-600 text-sm mb-4 leading-relaxed">{pkg.description}</p>
      )}

      {/* Weekday + Weekend prices side by side — from admin */}
      <div className="grid grid-cols-2 gap-2 mb-5">
        <div className={cn('rounded-lg px-3 py-2 text-center', t.priceBg)}>
          <p className="text-[10px] text-slate-500 font-medium mb-0.5">Weekday</p>
          <p className={cn('text-lg font-bold tabular-nums', t.priceText)}>{formatINR(pkg.pricePaise)}</p>
        </div>
        <div className={cn('rounded-lg px-3 py-2 text-center', t.priceBg)}>
          <p className="text-[10px] text-slate-500 font-medium mb-0.5">Weekend</p>
          <p className={cn('text-lg font-bold tabular-nums', t.priceText)}>{formatINR(pkg.weekendPricePaise)}</p>
        </div>
      </div>

      {/* All inclusions — from admin, no truncation */}
      <ul className="space-y-1.5 mb-5 flex-1">
        {pkg.inclusions.map((inc) => (
          <li key={inc} className="flex items-start gap-2 text-xs text-slate-700">
            <Check size={12} className={cn('mt-0.5 shrink-0', t.check)} aria-hidden="true" />
            {inc}
          </li>
        ))}
      </ul>

      {/* Guest count — from admin */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 border-t border-slate-200 pt-4 mb-4">
        <Users size={12} aria-hidden="true" />
        {pkg.includedGuests} guests included
      </div>

      <Button asChild fullWidth>
        <Link to={packageBookingPath(pkg.id)}>Book This Package</Link>
      </Button>
    </div>
  )
}
