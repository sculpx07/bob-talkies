import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FolderTree, Layers, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import {
  Button, ConfirmDialog, EmptyState, ErrorState, FormField, IconButton, Input, Menu, Modal, ROW_CARD, SOFT_TONES, Skeleton, SoftHeader, Switch, Textarea, useToast,
  type MenuItem, type SoftTone,
} from '@/admin/components/ui'
import { useDisclosure, useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { slugify } from '@/admin/lib/utils/slugify'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useAddonCategories, useDeleteCategory, useSaveCategory } from '../api'
import type { AddonCategory } from '../types'
import { Can } from '@/admin/auth/guards'

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  slug: z.string().trim().toLowerCase().refine((v) => !v || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), 'Use a-z, 0-9 and single dashes'),
  description: z.string().trim().max(300),
  sortOrder: z.number({ error: 'Enter a number' }).int().min(0).max(10000),
  isActive: z.boolean(),
})
type FormValues = z.infer<typeof schema>

function CategoryModal({ open, onOpenChange, category }: { open: boolean; onOpenChange: (o: boolean) => void; category?: AddonCategory }) {
  const toast = useToast()
  const save = useSaveCategory()
  const [formError, setFormError] = useState('')
  const defaults = (): FormValues => ({
    name: category?.name ?? '', slug: category?.slug ?? '', description: category?.description ?? '',
    sortOrder: category?.sortOrder ?? 0, isActive: category?.isActive ?? true,
  })
  const { register, control, handleSubmit, reset, setError, watch, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults() })

  useEffect(() => { if (open) { reset(defaults()); setFormError('') } }, [open, category]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = handleSubmit(async ({ slug, ...v }) => {
    setFormError('')
    try {
      await save.mutateAsync({ id: category?.id, ...v, ...(slug && { slug }) })
      toast.success(category ? 'Category saved' : 'Category added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, Object.keys(schema.shape)).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={category ? 'Edit category' : 'Add category'}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
          <Button onClick={submit} loading={isSubmitting}>{category ? 'Save' : 'Add category'}</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <FormField label="Name" required error={errors.name?.message}>
          {(f) => <Input {...f} placeholder="e.g. Balloons" {...register('name')} />}
        </FormField>
        <FormField label="Key" hint="Used by the website; changing it can hide the category there until the site is updated." error={errors.slug?.message}>
          {(f) => <Input {...f} placeholder={slugify(watch('name') || '') || 'made from the name'} {...register('slug')} />}
        </FormField>
        <FormField label="Description" error={errors.description?.message}>
          {(f) => <Textarea {...f} rows={2} {...register('description')} />}
        </FormField>
        <FormField label="Display order" error={errors.sortOrder?.message}>
          {(f) => <Input {...f} type="number" min={0} {...register('sortOrder', { valueAsNumber: true })} />}
        </FormField>
        <Controller control={control} name="isActive" render={({ field }) => (
          <Switch id="categoryActive" checked={field.value} onChange={field.onChange} label="Active" description="Inactive categories are hidden on the website." />
        )} />
      </form>
    </Modal>
  )
}

/** Add-on categories (Cakes, Effects, Decor Items, ...). */
export function CategoriesTab() {
  const toast = useToast()
  const { can } = useAuth()
  const categories = useAddonCategories()
  const save = useSaveCategory()
  const remove = useDeleteCategory()
  const add = useDisclosure()
  const edit = useDisclosureWith<AddonCategory>()
  const confirmDelete = useDisclosureWith<AddonCategory>()

  const tones = Object.keys(SOFT_TONES) as SoftTone[]

  const renderCategory = (c: AddonCategory, i: number) => {
    const items: MenuItem[] = [{ label: 'Edit', icon: <Pencil />, onSelect: () => edit.open(c) }]
    if (can(PERMISSIONS.ADDONS_DELETE)) {
      items.push({ label: c.addonCount ? `Delete (has ${c.addonCount} add-ons)` : 'Delete', icon: <Trash2 />, danger: true, disabled: c.addonCount > 0, onSelect: () => confirmDelete.open(c) })
    }
    return (
      <div
        key={c.id}
        role="button"
        tabIndex={0}
        onClick={() => edit.open(c)}
        onKeyDown={(e) => e.key === 'Enter' && edit.open(c)}
        className={cn(ROW_CARD, 'focus-ring flex cursor-pointer flex-col gap-4 transition-transform hover:-translate-y-0.5', !c.isActive && 'opacity-70')}
      >
        <div className="flex items-start justify-between gap-3">
          <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl [&>svg]:h-5 [&>svg]:w-5', SOFT_TONES[tones[i % tones.length]])}><Layers /></span>
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Switch
              checked={c.isActive}
              disabled={save.isPending && save.variables?.id === c.id}
              onChange={(isActive) => save.mutate({ id: c.id, isActive }, {
                onSuccess: (r) => toast.success(`${r.name} ${r.isActive ? 'shown' : 'hidden'}`),
                onError: (err) => toast.error('Could not change it', errorMessage(err)),
              })}
            />
            <Menu trigger={<IconButton label={`Actions for ${c.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>} items={items} />
          </div>
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-slate-900 dark:text-white">{c.name}</p>
          <p className="mt-0.5 truncate text-xs text-slate-400">/{c.slug}</p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2">
          <p className="tabular-nums"><span className="text-3xl font-bold text-slate-900 dark:text-white">{c.addonCount}</span> <span className="text-xs font-medium text-slate-500">{c.addonCount === 1 ? 'add-on' : 'add-ons'}</span></p>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-slate-500 dark:bg-white/[0.07] dark:text-slate-300">Order {c.sortOrder}</span>
        </div>
      </div>
    )
  }

  return (
    <div>
      <SoftHeader
        icon={<FolderTree />}
        tone="violet"
        title="Categories"
        description="Group add-ons on the website. Only empty categories can be deleted; deactivate the rest."
        actions={<Can permission={PERMISSIONS.ADDONS_EDIT}><Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={add.open}>Add category</Button></Can>}
      />
      {categories.error ? <ErrorState error={categories.error} retry={() => categories.refetch()} /> : categories.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-44 !rounded-[28px]" />)}</div>
      ) : !categories.data?.length ? (
        <EmptyState icon={<FolderTree className="h-5 w-5" />} title="No categories yet" action={<Can permission={PERMISSIONS.ADDONS_EDIT}><Button onClick={add.open}>Add category</Button></Can>} />
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{categories.data.map(renderCategory)}</div>
      )}
      <CategoryModal open={add.isOpen} onOpenChange={add.setOpen} />
      <CategoryModal open={edit.isOpen} onOpenChange={(o) => !o && edit.close()} category={edit.item ?? undefined} />
      <ConfirmDialog
        open={confirmDelete.isOpen}
        onOpenChange={(o) => !o && confirmDelete.close()}
        title={`Delete ${confirmDelete.item?.name}?`}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => confirmDelete.item && remove.mutate(confirmDelete.item.id, {
          onSuccess: () => { toast.success('Category deleted'); confirmDelete.close() },
          onError: (err) => { confirmDelete.close(); toast.error('Could not delete', errorMessage(err)) },
        })}
      />
    </div>
  )
}
