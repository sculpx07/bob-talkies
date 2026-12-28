/** The food menu (GET /public/food, Admin → Food menu). The same menu at every theatre. */

/** the green / red mark; none for drinks and other items without one */
export type FoodDiet = 'veg' | 'non_veg' | 'none'

/** A way an item is sold, with its own price. Most items have one, without a label. */
export interface FoodOption {
  id: string
  label: string
  pricePaise: number
  isOutOfStock: boolean
}

export interface FoodItem {
  id: string
  name: string
  /** what one is, e.g. "5 pcs" */
  serving: string
  description: string
  image?: string
  diet: FoodDiet
  /** fewest that can be ordered (bulk items) */
  minQuantity: number
  /** picked in the admin panel for the home page's food strip */
  showOnHome?: boolean
  options: FoodOption[]
}

export interface FoodCategory {
  id: string
  name: string
  note: string
  items: FoodItem[]
}

/** Food as it is ordered: an option of an item, and how many. */
export interface FoodLine {
  option: string
  quantity: number
}

/** Food already on a booking. */
export interface BookedFood extends FoodLine {
  name: string
  unitPricePaise: number
}
