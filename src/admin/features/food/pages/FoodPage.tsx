import { useMemo, useState } from 'react'
import { FolderPlus, Plus, UtensilsCrossed } from 'lucide-react'
import { Can } from '@/admin/auth/guards'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, ConfirmDialog, EmptyState, ErrorState, LoadingBlock, SearchInput, Select, useToast } from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SEARCH, PILL_SECONDARY, PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { errorMessage } from '@/admin/lib/api/errors'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useDeleteFoodCategory, useDeleteFoodItem, useFoodMenu } from '../api'
import { FoodCategoryCard } from '../components/FoodCategoryCard'
import { FoodCategoryModal } from '../components/FoodCategoryModal'
import { FoodItemModal } from '../components/FoodItemModal'
import type { FoodCategory, FoodItem } from '../types'

const STATUS: Record<string, { label: string; is: (i: FoodItem) => boolean }> = {
  orderable: { label: 'Can be ordered', is: (i) => i.isAvailable && !i.isOutOfStock },
  out: { label: 'Out of stock', is: (i) => i.isOutOfStock || i.options.some((o) => o.isOutOfStock) },
  hidden: { label: 'Not on the menu', is: (i) => !i.isAvailable },
  home: { label: 'On the home page', is: (i) => i.showOnHome },
}
const STATUS_OPTIONS = Object.entries(STATUS).map(([value, { label }]) => ({ value, label }))

/** Admin → Food menu: what can be ordered with a booking, by category. The same menu for every theatre. */
export default function FoodPage() {
  const toast = useToast()
  const menu = useFoodMenu()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  // the item dialog: an item to edit, or a new one in a category
  const itemDialog = useDisclosureWith<{ item?: FoodItem; categoryId?: string }>()
  const categoryDialog = useDisclosureWith<{ category?: FoodCategory }>()
  const itemToDelete = useDisclosureWith<FoodItem>()
  const categoryToDelete = useDisclosureWith<FoodCategory>()
  const deleteItem = useDeleteFoodItem()
  const deleteCategory = useDeleteFoodCategory()

  const categories = menu.data ?? []
  const filtering = Boolean(search.trim() || status)
  const shown = useMemo(() => {
    const all = menu.data ?? []
    if (!filtering) return all
    const text = search.trim().toLowerCase()
    return all
      .map((c) => ({ ...c, items: c.items.filter((i) => (!text || i.name.toLowerCase().includes(text) || c.name.toLowerCase().includes(text)) && (!status || STATUS[status].is(i))) }))
      .filter((c) => c.items.length)
  }, [menu.data, search, status, filtering])

  const addCategory = (
    <Can permission={PERMISSIONS.FOOD_EDIT}>
      <Button variant="secondary" className={PILL_SECONDARY} leftIcon={<FolderPlus className="h-4 w-4" />} onClick={() => categoryDialog.open({})}>Add category</Button>
    </Can>
  )

  return (
    <>
      <PageHeader
        title="Food menu"
        description="Food and drinks customers can add to a booking, on the website and in manual bookings. The same menu for every theatre. “Home page” picks what the home page shows; with nothing picked, it shows everything."
        actions={(
          <>
            {addCategory}
            <Can permission={PERMISSIONS.FOOD_CREATE}>
              <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} disabled={!categories.length} onClick={() => itemDialog.open({})}>Add item</Button>
            </Can>
          </>
        )}
      />

      {menu.isLoading ? <LoadingBlock /> : menu.error ? <ErrorState error={menu.error} retry={() => menu.refetch()} /> : (
        <>
          {categories.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <SearchInput value={search} onChange={setSearch} delay={150} placeholder="Search food" className={PILL_SEARCH} />
              <div className="w-52"><Select aria-label="Status" className={PILL_SELECT} value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All items" options={STATUS_OPTIONS} /></div>
            </div>
          )}
          {shown.length ? (
            <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-2">
              {shown.map((c) => (
                <FoodCategoryCard
                  key={c.id}
                  category={c}
                  onAddItem={() => itemDialog.open({ categoryId: c.id })}
                  onEdit={() => categoryDialog.open({ category: c })}
                  onDelete={() => categoryToDelete.open(c)}
                  onEditItem={(item) => itemDialog.open({ item })}
                  onDeleteItem={itemToDelete.open}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<UtensilsCrossed className="h-5 w-5" />}
              title={filtering ? 'No food matches' : 'No food yet'}
              description={filtering ? 'Try another name or status.' : 'Add a category first, then its items. The website shows the Food step once something is on the menu.'}
              action={filtering ? undefined : addCategory}
            />
          )}
        </>
      )}

      <FoodItemModal open={itemDialog.isOpen} onClose={itemDialog.close} item={itemDialog.item?.item} categoryId={itemDialog.item?.categoryId} categories={categories} />
      <FoodCategoryModal open={categoryDialog.isOpen} onClose={categoryDialog.close} category={categoryDialog.item?.category} nextOrder={Math.max(0, ...categories.map((c) => c.sortOrder)) + 1} />
      <ConfirmDialog
        open={itemToDelete.isOpen}
        onOpenChange={(o) => !o && itemToDelete.close()}
        title={`Delete ${itemToDelete.item?.name}?`}
        description="Bookings that already have it keep it. To stop selling it for a while, switch off “On menu” instead."
        confirmLabel="Delete"
        tone="danger"
        loading={deleteItem.isPending}
        onConfirm={() => itemToDelete.item && deleteItem.mutate(itemToDelete.item.id, {
          onSuccess: () => { toast.success('Item deleted'); itemToDelete.close() },
          onError: (err) => { itemToDelete.close(); toast.error('Could not delete', errorMessage(err)) },
        })}
      />
      <ConfirmDialog
        open={categoryToDelete.isOpen}
        onOpenChange={(o) => !o && categoryToDelete.close()}
        title={`Delete ${categoryToDelete.item?.name}?`}
        description="Only an empty category can be deleted."
        confirmLabel="Delete"
        tone="danger"
        loading={deleteCategory.isPending}
        onConfirm={() => categoryToDelete.item && deleteCategory.mutate(categoryToDelete.item.id, {
          onSuccess: () => { toast.success('Category deleted'); categoryToDelete.close() },
          onError: (err) => { categoryToDelete.close(); toast.error('Could not delete', errorMessage(err)) },
        })}
      />
    </>
  )
}
