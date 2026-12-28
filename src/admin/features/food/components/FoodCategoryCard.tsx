import { MoreHorizontal, Pencil, Plus, Trash2, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { Can } from '@/admin/auth/guards'
import { Badge, Button, Card, IconButton, Menu, Switch, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatPaise } from '@/admin/lib/utils/money'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useSaveFoodItem } from '../api'
import type { FoodCategory, FoodItem } from '../types'
import { DietMark } from './DietMark'

interface FoodCategoryCardProps {
  /** with the items to show (already filtered) */
  category: FoodCategory
  onAddItem: () => void
  onEdit: () => void
  onDelete: () => void
  onEditItem: (item: FoodItem) => void
  onDeleteItem: (item: FoodItem) => void
}

/** One category with its items: price and quick stock / menu switches on each row. */
export function FoodCategoryCard({ category, onAddItem, onEdit, onDelete, onEditItem, onDeleteItem }: FoodCategoryCardProps) {
  const { can } = useAuth()
  const menu = [
    ...(can(PERMISSIONS.FOOD_EDIT) ? [{ label: 'Edit category', icon: <Pencil />, onSelect: onEdit }] : []),
    ...(can(PERMISSIONS.FOOD_DELETE) ? [{ label: 'Delete category', icon: <Trash2 />, danger: true, onSelect: onDelete }] : []),
  ]
  return (
    <Card className="!rounded-[28px] !border-slate-100 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold tracking-tight text-slate-900">
            {category.name}
            {!category.isActive && <Badge tone="warning">Hidden</Badge>}
          </h2>
          {category.note && <p className="mt-0.5 text-[13px] text-slate-500">{category.note}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Can permission={PERMISSIONS.FOOD_CREATE}><Button size="sm" variant="ghost" leftIcon={<Plus className="h-4 w-4" />} onClick={onAddItem}>Add item</Button></Can>
          {menu.length > 0 && <Menu trigger={<IconButton label={`Actions for ${category.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>} items={menu} />}
        </div>
      </div>
      {category.items.length ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {category.items.map((item) => <ItemRow key={item.id} item={item} onEdit={() => onEditItem(item)} onDelete={() => onDeleteItem(item)} />)}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-400">No items yet.</p>
      )}
    </Card>
  )
}

function ItemRow({ item, onEdit, onDelete }: { item: FoodItem; onEdit: () => void; onDelete: () => void }) {
  const toast = useToast()
  const { can } = useAuth()
  const save = useSaveFoodItem()
  const mayEdit = can(PERMISSIONS.FOOD_EDIT)
  const change = (status: { isAvailable?: boolean; isOutOfStock?: boolean; showOnHome?: boolean }, done: string) =>
    save.mutate({ id: item.id, ...status }, {
      onSuccess: () => toast.success(`${item.name} ${done}`),
      onError: (err) => toast.error('Could not change it', errorMessage(err)),
    })
  const about = [item.serving, item.minQuantity > 1 && `minimum ${item.minQuantity}`].filter(Boolean).join(' · ')
  const menu = [
    ...(mayEdit ? [{ label: 'Edit', icon: <Pencil />, onSelect: onEdit }] : []),
    ...(can(PERMISSIONS.FOOD_DELETE) ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: onDelete }] : []),
  ]

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <span className={cn('grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-slate-300', !item.isAvailable && 'opacity-50')}>
        {item.image ? <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" /> : <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />}
      </span>
      <div className={cn('min-w-0 flex-1 basis-40', !item.isAvailable && 'opacity-50')}>
        <p className="flex items-center gap-2 text-sm font-medium text-slate-900"><DietMark diet={item.diet} />{item.name}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          <span className="font-semibold tabular-nums text-slate-700">
            {item.options.map((o) => `${o.label ? `${o.label} ` : ''}${formatPaise(o.pricePaise)}`).join(' / ')}
          </span>
          {about && ` · ${about}`}
        </p>
      </div>
      <div className="flex items-center gap-5">
        <QuickSwitch label="In stock" of={item.name} checked={!item.isOutOfStock} disabled={!mayEdit || save.isPending} onChange={(on) => change({ isOutOfStock: !on }, on ? 'is in stock' : 'is out of stock')} />
        <QuickSwitch label="On menu" of={item.name} checked={item.isAvailable} disabled={!mayEdit || save.isPending} onChange={(on) => change({ isAvailable: on }, on ? 'is on the menu' : 'is hidden from the menu')} />
        <QuickSwitch label="Home page" of={item.name} checked={item.showOnHome} disabled={!mayEdit || save.isPending} onChange={(on) => change({ showOnHome: on }, on ? 'is picked for the home page' : 'is no longer picked for the home page')} />
        {menu.length > 0 && <Menu trigger={<IconButton label={`Actions for ${item.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>} items={menu} />}
      </div>
    </li>
  )
}

function QuickSwitch({ label, of, checked, disabled, onChange }: { label: string; of: string; checked: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <div role="group" aria-label={`${of}: ${label}`} className="flex flex-col items-center gap-1">
      <Switch checked={checked} disabled={disabled} onChange={onChange} />
      <span className="text-[11px] text-slate-500">{label}</span>
    </div>
  )
}
