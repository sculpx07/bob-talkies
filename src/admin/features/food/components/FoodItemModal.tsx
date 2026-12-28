import { useEffect, useState } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import {
  Button, FormField, IconButton, ImageDropzone, Input, Modal, MoneyInput, SegmentedControl, Select, Switch, Textarea, useToast,
} from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { IMAGE_UPLOAD } from '@/admin/constants/catalog'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { uploadFoodPhoto, useSaveFoodItem } from '../api'
import { foodItemSchema, toItemForm, toItemInput, type FoodItemForm } from '../schema'
import type { FoodCategory, FoodItem } from '../types'

const DIET_OPTIONS = [
  { value: 'veg', label: 'Veg' },
  { value: 'non_veg', label: 'Non-veg' },
  { value: 'none', label: 'No mark' },
] as const
const NEW_OPTION = { label: '', price: NaN, isOutOfStock: false }

interface FoodItemModalProps {
  open: boolean
  onClose: () => void
  /** the item to edit; none = add one */
  item?: FoodItem
  /** preselected for a new item */
  categoryId?: string
  categories: FoodCategory[]
}

/** Add or edit a food item: what it is, its price (or a price per option), and whether it can be ordered. */
export function FoodItemModal({ open, onClose, item, categoryId = '', categories }: FoodItemModalProps) {
  const toast = useToast()
  const save = useSaveFoodItem()
  const [formError, setFormError] = useState('')
  const [uploading, setUploading] = useState(false)
  const { register, control, handleSubmit, reset, setError, setValue, watch, formState: { errors, isSubmitting } } =
    useForm<FoodItemForm>({ resolver: zodResolver(foodItemSchema), defaultValues: toItemForm(item, categoryId) })
  const options = useFieldArray({ control, name: 'options', keyName: 'key' })
  const image = watch('image')
  const several = options.fields.length > 1

  useEffect(() => {
    if (open) { reset(toItemForm(item, categoryId)); setFormError('') }
  }, [open, item, categoryId, reset])

  const upload = async (file: File) => {
    setUploading(true)
    try { setValue('image', await uploadFoodPhoto(file), { shouldDirty: true }) }
    catch (err) { toast.error('Photo not uploaded', errorMessage(err)) }
    finally { setUploading(false) }
  }

  const submit = handleSubmit(async (values) => {
    setFormError('')
    try {
      const saved = await save.mutateAsync({ id: item?.id, ...toItemInput(values) })
      toast.success(item ? `${saved.name} saved` : `${saved.name} added`)
      onClose()
    } catch (err) {
      setFormError(applyServerErrors(err, setError, Object.keys(foodItemSchema.shape), (f) => f.replace('pricePaise', 'price')).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={item ? 'Edit food item' : 'Add food item'}
      footer={
        <>
          <Button variant="secondary" className={PILL_SECONDARY} onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting} disabled={uploading}>{item ? 'Save' : 'Add item'}</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className={`space-y-5 ${SOFT_MODAL}`}>
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Name" required error={errors.name?.message}>{(f) => <Input {...f} placeholder="e.g. Veg Samosa" {...register('name')} />}</FormField>
          <FormField label="Category" required error={errors.category?.message}>
            {(f) => <Select {...f} placeholder="Pick one" options={categories.map((c) => ({ value: c.id, label: c.name }))} {...register('category')} />}
          </FormField>
          <FormField label="What one is" hint="Optional, e.g. 5 pcs" error={errors.serving?.message}>{(f) => <Input {...f} {...register('serving')} />}</FormField>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-slate-700">Mark</p>
            <Controller control={control} name="diet" render={({ field }) => (
              <SegmentedControl label="Mark" value={field.value} onChange={field.onChange} options={[...DIET_OPTIONS]} />
            )} />
          </div>
        </div>

        <fieldset className="rounded-xl border border-slate-200 p-4">
          <legend className="px-1 font-medium text-slate-700">{several ? 'Options and prices' : 'Price'}</legend>
          <ul className="space-y-3">
            {options.fields.map((row, i) => (
              <li key={row.key} className="flex items-start gap-3">
                {several && (
                  <div className="min-w-0 flex-1">
                    <Input aria-label={`Option ${i + 1} name`} placeholder={i ? 'e.g. Fried' : 'e.g. Boiled'} invalid={Boolean(errors.options?.[i]?.label)} {...register(`options.${i}.label`)} />
                    {errors.options?.[i]?.label && <p className="mt-1 text-xs text-red-600">{errors.options[i].label.message}</p>}
                  </div>
                )}
                <div className={several ? 'w-28 shrink-0 sm:w-32' : 'w-full sm:w-48'}>
                  <MoneyInput aria-label={several ? `Option ${i + 1} price` : 'Price'} invalid={Boolean(errors.options?.[i]?.price)} {...register(`options.${i}.price`, { valueAsNumber: true })} />
                  {errors.options?.[i]?.price && <p className="mt-1 text-xs text-red-600">{errors.options[i].price.message}</p>}
                </div>
                {several && <IconButton label={`Remove option ${i + 1}`} onClick={() => { options.remove(i); if (options.fields.length === 2) setValue(`options.0.label`, '') }}><Trash2 className="h-4 w-4" /></IconButton>}
              </li>
            ))}
          </ul>
          {options.fields.length < 10 && (
            <Button variant="ghost" size="sm" className="mt-2" leftIcon={<Plus className="h-4 w-4" />} onClick={() => options.append(NEW_OPTION)}>
              {several ? 'Add option' : 'Sold in more than one way? Add an option'}
            </Button>
          )}
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Minimum order" hint="More than 1 for bulk items, e.g. 20" error={errors.minQuantity?.message}>
            {(f) => <Input {...f} type="number" min={1} max={200} {...register('minQuantity', { valueAsNumber: true })} />}
          </FormField>
          <FormField label="Description" hint="Optional, shown under the name" error={errors.description?.message}>
            {(f) => <Textarea {...f} rows={2} {...register('description')} />}
          </FormField>
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-medium text-slate-700">Photo <span className="font-normal text-slate-400">(optional)</span></p>
          {image ? (
            <div className="flex items-center gap-4">
              <img src={image} alt="" className="h-20 w-20 rounded-2xl object-cover" />
              <Button variant="secondary" size="sm" onClick={() => setValue('image', '', { shouldDirty: true })}>Remove photo</Button>
            </div>
          ) : (
            <ImageDropzone accept={IMAGE_UPLOAD.accept} maxFileMb={IMAGE_UPLOAD.maxFileMb} remaining={1} multiple={false} uploading={uploading} onFiles={([file]) => upload(file)} onReject={(m) => toast.error(m)} />
          )}
        </div>

        <Controller control={control} name="isAvailable" render={({ field }) => (
          <Switch id="foodAvailable" checked={field.value} onChange={field.onChange} label="On the menu" description="Off: hidden from the website and manual bookings." />
        )} />
        <Controller control={control} name="isOutOfStock" render={({ field }) => (
          <Switch id="foodInStock" checked={!field.value} onChange={(on) => field.onChange(!on)} label="In stock" description="Off: still shown, but cannot be ordered." />
        )} />
        <Controller control={control} name="showOnHome" render={({ field }) => (
          <Switch id="foodOnHome" checked={field.value} onChange={field.onChange} label="Show on home page" description="In the moving food strip on the home page. The booking menu stays the same." />
        )} />
      </form>
    </Modal>
  )
}
