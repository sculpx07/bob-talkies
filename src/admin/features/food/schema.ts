import { z } from 'zod'
import { paiseToRupees, rupeesToPaise } from '@/admin/lib/utils/money'
import type { FoodItem, FoodItemInput } from './types'

const option = z.object({
  id: z.string().optional(),
  label: z.string().trim().max(40, 'At most 40 characters'),
  /** rupees */
  price: z.number({ error: 'Enter a price' }).min(0, 'Enter a price'),
  isOutOfStock: z.boolean(),
})

export const foodItemSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    category: z.string().min(1, 'Pick a category'),
    serving: z.string().trim().max(40, 'At most 40 characters'),
    description: z.string().trim().max(300, 'At most 300 characters'),
    image: z.string(),
    diet: z.enum(['veg', 'non_veg', 'none']),
    options: z.array(option).min(1).max(10),
    minQuantity: z.number({ error: 'Enter a number' }).int().min(1, 'At least 1').max(200, 'At most 200'),
    isAvailable: z.boolean(),
    isOutOfStock: z.boolean(),
    showOnHome: z.boolean(),
  })
  .superRefine(({ options }, ctx) => {
    if (options.length < 2) return
    const labels = options.map((o) => o.label.toLowerCase())
    labels.forEach((label, i) => {
      if (!label) ctx.addIssue({ code: 'custom', path: ['options', i, 'label'], message: 'Name this option' })
      else if (labels.indexOf(label) !== i) ctx.addIssue({ code: 'custom', path: ['options', i, 'label'], message: 'Already used' })
    })
  })
export type FoodItemForm = z.infer<typeof foodItemSchema>

export const toItemForm = (item: FoodItem | undefined, category: string): FoodItemForm => ({
  name: item?.name ?? '',
  category: item?.category ?? category,
  serving: item?.serving ?? '',
  description: item?.description ?? '',
  image: item?.image ?? '',
  diet: item?.diet ?? 'veg',
  options: item?.options.map((o) => ({ id: o.id, label: o.label, price: Number(paiseToRupees(o.pricePaise)), isOutOfStock: o.isOutOfStock }))
    ?? [{ label: '', price: NaN, isOutOfStock: false }],
  minQuantity: item?.minQuantity ?? 1,
  isAvailable: item?.isAvailable ?? true,
  isOutOfStock: item?.isOutOfStock ?? false,
  showOnHome: item?.showOnHome ?? false,
})

export const toItemInput = ({ options, ...form }: FoodItemForm): FoodItemInput => ({
  ...form,
  options: options.map(({ id, label, price, isOutOfStock }) => ({
    ...(id && { id }),
    label,
    pricePaise: rupeesToPaise(price) ?? 0,
    isOutOfStock,
  })),
})
