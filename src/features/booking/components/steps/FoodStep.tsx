import { useMemo } from 'react'
import { useFoodMenu } from '@/features/catalog/api'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatINR } from '@/lib/utils/currency'
import { useBooking } from '../../state/booking.context'
import { foodByOption } from '../../food'
import { FoodMenu } from '../FoodMenu'

/** Optional: snacks and drinks for the celebration, added to the bill. After the add-ons, before payment. */
export function FoodStep() {
  const { state, dispatch } = useBooking()
  const { data: menu, isLoading, refetch } = useFoodMenu()
  const totalPaise = useMemo(() => {
    const byOption = foodByOption(menu ?? [])
    return state.food.reduce((sum, l) => sum + (byOption.get(l.option)?.option.pricePaise ?? 0) * l.quantity, 0)
  }, [menu, state.food])
  const count = state.food.reduce((sum, l) => sum + l.quantity, 0)

  return (
    <div>
      <h2 className="mb-1 font-display text-3xl font-bold text-[#3d0a24] md:text-4xl">Hungry? Add food &amp; drinks</h2>
      <p className="mb-5 text-sm text-[#5b2535]">Optional: we serve it at your celebration. You can skip this step.</p>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-24 w-full" rounded="lg" />)}</div>
      ) : !menu ? (
        <p className="rounded-2xl bg-[rgba(255,255,255,0.10)] px-4 py-8 text-center text-sm">
          The food menu could not be loaded. <button type="button" onClick={() => refetch()} className="font-bold underline">Try again</button>, or continue without food.
        </p>
      ) : (
        <>
          {count > 0 && (
            <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-[rgba(245,199,106,0.16)] px-4 py-3 text-sm ring-1 ring-[#F5C76A]/50">
              <span>{count} {count === 1 ? 'item' : 'items'} · <strong>{formatINR(totalPaise)}</strong></span>
              <button type="button" onClick={() => dispatch({ type: 'SET_FOOD', food: [] })} className="text-xs font-semibold underline underline-offset-2">Remove all</button>
            </div>
          )}
          <FoodMenu menu={menu} value={state.food} onChange={(food) => dispatch({ type: 'SET_FOOD', food })} />
        </>
      )}
    </div>
  )
}
