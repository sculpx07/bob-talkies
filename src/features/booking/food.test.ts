import { describe, expect, it } from 'vitest'
import type { FoodCategory } from '@/schemas/food'
import { allowedQuantity, foodSummary, orderable, withQuantity } from './food'

const option = (id: string, label = '', isOutOfStock = false) => ({ id, label, pricePaise: 7000, isOutOfStock })
const item = (name: string, options: ReturnType<typeof option>[]) => ({ id: name, name, serving: '', description: '', diet: 'veg' as const, minQuantity: 1, options })
const menu: FoodCategory[] = [{ id: 'c', name: 'Maggi', note: '', items: [item('Veg Maggi', [option('b', 'Boiled'), option('f', 'Fried', true)]), item('Samosa', [option('s')])] }]

describe('food on a booking', () => {
  it('adds, changes and removes a line', () => {
    const one = withQuantity([], 's', 2)
    expect(one).toEqual([{ option: 's', quantity: 2 }])
    expect(withQuantity(one, 's', 3)).toEqual([{ option: 's', quantity: 3 }])
    expect(withQuantity(one, 's', 0)).toEqual([])
  })

  it('keeps quantities within what can be ordered', () => {
    const single = { min: 1, max: 200, from: 1 }
    expect(allowedQuantity(0, single)).toBe(0)
    expect(allowedQuantity(250, single)).toBe(200)
    const bulk = { min: 20, max: 200, from: 20 }
    expect(allowedQuantity(19, bulk)).toBe(0) // minus at the minimum takes it off
    expect(allowedQuantity(5, bulk)).toBe(20) // typed too few
    expect(allowedQuantity(45, bulk)).toBe(45)
    expect(allowedQuantity(NaN, bulk)).toBe(0)
  })

  it('drops what cannot be ordered any more, and names the rest', () => {
    const food = [{ option: 'b', quantity: 1 }, { option: 'f', quantity: 1 }, { option: 'gone', quantity: 1 }, { option: 's', quantity: 2 }]
    const left = orderable(food, menu)
    expect(left.map((l) => l.option)).toEqual(['b', 's'])
    expect(foodSummary(left, menu)).toBe('Veg Maggi (Boiled), Samosa × 2')
  })
})
