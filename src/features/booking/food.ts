import type { FoodCategory, FoodItem, FoodLine, FoodOption } from '@/schemas/food'

/** Most of one food item on a booking (bob-admin src/constants/food.js). */
export const MAX_FOOD_QUANTITY = 200

export interface FoodChoice { item: FoodItem; option: FoodOption; name: string }

/** Everything on the menu by option id; `name` is as the bill shows it, e.g. "Veg Maggi (Boiled)". */
export function foodByOption(menu: FoodCategory[]): Map<string, FoodChoice> {
  return new Map(menu.flatMap((c) => c.items).flatMap((item) =>
    item.options.map((option) => [option.id, { item, option, name: option.label ? `${item.name} (${option.label})` : item.name }] as const)))
}

export const quantityOf = (food: FoodLine[], option: string) => food.find((l) => l.option === option)?.quantity ?? 0

/** The lines with this option's quantity changed (0 takes it off). */
export function withQuantity(food: FoodLine[], option: string, quantity: number): FoodLine[] {
  if (quantity <= 0) return food.filter((l) => l.option !== option)
  return quantityOf(food, option) ? food.map((l) => (l.option === option ? { option, quantity } : l)) : [...food, { option, quantity }]
}

/**
 * A quantity as it may be ordered: 0, or from the item's minimum up to `max`.
 * Going down from the minimum takes the item off; any other smaller number becomes the minimum.
 */
export function allowedQuantity(wanted: number, { min, max, from }: { min: number; max: number; from: number }): number {
  if (!Number.isFinite(wanted) || wanted <= 0) return 0
  if (wanted < min && wanted < max) return from === min && wanted === min - 1 ? 0 : Math.min(min, max)
  return Math.min(Math.floor(wanted), max)
}

/** The lines that can still be ordered (the rest went off the menu or out of stock since they were picked). */
export function orderable(food: FoodLine[], menu: FoodCategory[]): FoodLine[] {
  const byOption = foodByOption(menu)
  return food.filter((l) => byOption.get(l.option)?.option.isOutOfStock === false)
}

/** "Veg Samosa × 2, Mojito" */
export function foodSummary(food: FoodLine[], menu: FoodCategory[]): string {
  const byOption = foodByOption(menu)
  return food.map((l) => `${byOption.get(l.option)?.name ?? 'Item'}${l.quantity > 1 ? ` × ${l.quantity}` : ''}`).join(', ')
}
