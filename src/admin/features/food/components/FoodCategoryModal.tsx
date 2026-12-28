import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, FormField, Input, Modal, Switch, useToast } from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { applyServerErrors } from '@/admin/lib/forms'
import { useSaveFoodCategory } from '../api'
import type { FoodCategory } from '../types'

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  note: z.string().trim().max(150, 'At most 150 characters'),
  sortOrder: z.number({ error: 'Enter a number' }).int().min(0).max(10000),
  isActive: z.boolean(),
})
type FormValues = z.infer<typeof schema>

const toForm = (category: FoodCategory | undefined, nextOrder: number): FormValues => ({
  name: category?.name ?? '', note: category?.note ?? '', sortOrder: category?.sortOrder ?? nextOrder, isActive: category?.isActive ?? true,
})

/** Add or edit a food category; `nextOrder` puts a new one last. */
export function FoodCategoryModal({ open, onClose, category, nextOrder }: { open: boolean; onClose: () => void; category?: FoodCategory; nextOrder: number }) {
  const toast = useToast()
  const save = useSaveFoodCategory()
  const [formError, setFormError] = useState('')
  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(category, nextOrder) })

  useEffect(() => {
    if (open) { reset(toForm(category, nextOrder)); setFormError('') }
  }, [open, category, nextOrder, reset])

  const submit = handleSubmit(async (values) => {
    setFormError('')
    try {
      await save.mutateAsync({ id: category?.id, ...values })
      toast.success(category ? 'Category saved' : 'Category added')
      onClose()
    } catch (err) {
      setFormError(applyServerErrors(err, setError, Object.keys(schema.shape)).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={category ? 'Edit category' : 'Add category'}
      footer={
        <>
          <Button variant="secondary" className={PILL_SECONDARY} onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{category ? 'Save' : 'Add category'}</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className={`space-y-5 ${SOFT_MODAL}`}>
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <FormField label="Name" required error={errors.name?.message}>{(f) => <Input {...f} placeholder="e.g. Pizzas" {...register('name')} />}</FormField>
        <FormField label="Note" hint="Optional, shown under the category name" error={errors.note?.message}>{(f) => <Input {...f} {...register('note')} />}</FormField>
        <FormField label="Display order" hint="Lower numbers come first" error={errors.sortOrder?.message}>{(f) => <Input {...f} type="number" min={0} {...register('sortOrder', { valueAsNumber: true })} />}</FormField>
        <Controller control={control} name="isActive" render={({ field }) => (
          <Switch id="foodCategoryActive" checked={field.value} onChange={field.onChange} label="Shown" description="Off: the category and everything in it is hidden from the menu." />
        )} />
      </form>
    </Modal>
  )
}
