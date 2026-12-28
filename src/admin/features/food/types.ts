import type { FoodDiet } from '@/schemas/food'

/** Shapes from bob-admin (src/models/foodItem.model.js, foodCategory.model.js). Money is paise. */

export type { FoodDiet }

/** A way an item is sold, with its own price; most items have one, without a label. */
export interface FoodOption {
  id: string
  label: string
  pricePaise: number
  isOutOfStock: boolean
}

export interface FoodItem {
  id: string
  name: string
  category: string
  /** what one is, e.g. "5 pcs" */
  serving: string
  description: string
  image: string
  diet: FoodDiet
  options: FoodOption[]
  /** fewest that can be ordered (bulk items) */
  minQuantity: number
  /** on the menu at all */
  isAvailable: boolean
  isOutOfStock: boolean
  /** in the home page's food strip */
  showOnHome: boolean
  sortOrder: number
}

export interface FoodCategory {
  id: string
  name: string
  note: string
  sortOrder: number
  isActive: boolean
  items: FoodItem[]
}

export interface FoodItemInput {
  name: string
  category: string
  serving: string
  description: string
  image: string
  diet: FoodDiet
  /** keep `id` to update an option; omit it for a new one */
  options: Array<{ id?: string; label: string; pricePaise: number; isOutOfStock: boolean }>
  minQuantity: number
  isAvailable: boolean
  isOutOfStock: boolean
  showOnHome: boolean
}

export interface FoodCategoryInput {
  name: string
  note: string
  sortOrder?: number
  isActive: boolean
}
