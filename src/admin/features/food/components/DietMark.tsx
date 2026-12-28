import { cn } from '@/admin/lib/utils/cn'
import type { FoodDiet } from '../types'

/** The square veg / non-veg mark used on food in India; nothing for drinks and other unmarked items. */
export function DietMark({ diet, className }: { diet: FoodDiet; className?: string }) {
  if (diet === 'none') return null
  const veg = diet === 'veg'
  return (
    <span role="img" aria-label={veg ? 'Veg' : 'Non-veg'} title={veg ? 'Veg' : 'Non-veg'} className={cn('inline-grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[3px] border-[1.5px] bg-white', veg ? 'border-green-700' : 'border-red-700', className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', veg ? 'bg-green-700' : 'bg-red-700')} />
    </span>
  )
}
