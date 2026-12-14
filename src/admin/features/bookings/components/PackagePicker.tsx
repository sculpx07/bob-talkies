import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Badge, Skeleton } from '@/admin/components/ui'
import { usePackageOptions } from '@/admin/features/packages/api'
import { tierOption } from '@/admin/features/packages/constants'
import type { CelebrationPackage } from '@/admin/features/packages/types'
import { isPackageAtTheatre } from '@/admin/features/packages/utils'
import { isWeekendDate } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'

const priceOn = (pkg: CelebrationPackage, date: string) => (isWeekendDate(date) ? pkg.weekendPricePaise : pkg.pricePaise)

/**
 * Book at the theatre's own price, or as a package (Silver, Gold, ...): the package's
 * price replaces the slot price and covers its included guests. '' = no package.
 */
export function PackagePicker({ theatreId, date, value, onChange }: {
  theatreId: string
  date: string
  value: string
  onChange: (packageId: string) => void
}) {
  const packages = usePackageOptions()
  const offered = (packages.data ?? []).filter((p) => isPackageAtTheatre(p, theatreId))
  const weekend = isWeekendDate(date)

  if (packages.isLoading) return <div className="grid gap-3 sm:grid-cols-2">{[1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>
  if (!offered.length) return <p className="text-sm text-slate-500">No packages are offered at this theatre. The booking uses the theatre price.</p>

  return (
    <div role="radiogroup" aria-label="Package" className="grid gap-3 sm:grid-cols-2">
      <Option selected={!value} onSelect={() => onChange('')} title="No package" subtitle="Theatre price, extras as chosen" />
      {offered.map((pkg) => {
        const tier = tierOption(pkg.tier)
        return (
          <Option
            key={pkg.id}
            selected={value === pkg.id}
            onSelect={() => onChange(pkg.id)}
            title={pkg.name}
            badge={<Badge tone={tier.tone}>{tier.label}</Badge>}
            price={`${formatPaise(priceOn(pkg, date))}${date ? ` ${weekend ? 'weekend' : 'weekday'}` : ''}`}
            subtitle={`${pkg.includedGuests} ${pkg.includedGuests === 1 ? 'guest' : 'guests'} included`}
            inclusions={pkg.inclusions}
          />
        )
      })}
    </div>
  )
}

function Option({ selected, onSelect, title, subtitle, badge, price, inclusions = [] }: {
  selected: boolean
  onSelect: () => void
  title: string
  subtitle: string
  badge?: ReactNode
  price?: string
  inclusions?: string[]
}) {
  const shown = inclusions.slice(0, 3)
  const more = inclusions.length - shown.length
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'relative rounded-2xl p-4 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
        selected
          ? 'bg-violet-50 ring-2 ring-violet-500 dark:bg-violet-500/10'
          : 'bg-zinc-50 ring-1 ring-zinc-200 hover:bg-white hover:ring-violet-300 dark:bg-[#181e34] dark:ring-white/10 dark:hover:ring-violet-400/40'
      )}
    >
      {selected && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white"><Check className="h-3 w-3" aria-hidden /></span>}
      <div className="flex items-center gap-2 pr-6">
        <span className="font-semibold text-[#0f172b] dark:text-white">{title}</span>
        {badge}
      </div>
      {price && <p className="mt-1 text-sm font-bold tabular-nums text-violet-700 dark:text-violet-300">{price}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
      {shown.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-slate-600 dark:text-slate-300" title={inclusions.join('\n')}>
          {shown.map((i) => <li key={i} className="truncate">• {i}</li>)}
          {more > 0 && <li className="text-slate-400">+ {more} more</li>}
        </ul>
      )}
    </button>
  )
}
