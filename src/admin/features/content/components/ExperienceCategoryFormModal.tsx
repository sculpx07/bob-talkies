import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, Input, Modal, Switch, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { slugify } from '@/admin/lib/utils/slugify'
import { experienceCategoryApi } from '../api'
import {
  EXPERIENCE_CATEGORY_FORM_FIELDS, experienceCategoryFormSchema, experienceCategoryToForm, formToExperienceCategory, type ExperienceCategoryFormValues,
} from '../schema'
import type { ExperienceCategory } from '../types'
import { ColorField, IconPicker } from './HomeFields'
import { ImageLinkField } from './ImageLinkField'

/** Add or edit a tab of the home page's "Every Experience" section. */
export function ExperienceCategoryFormModal({ open, onOpenChange, category, readOnly }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  category?: ExperienceCategory
  readOnly?: boolean
}) {
  const toast = useToast()
  const create = experienceCategoryApi.useCreate()
  const update = experienceCategoryApi.useUpdate()
  const [formError, setFormError] = useState('')
  const isNew = !category

  const { register, control, handleSubmit, reset, setError, setValue, watch, formState: { errors, isSubmitting, dirtyFields } } = useForm<ExperienceCategoryFormValues>({
    resolver: zodResolver(experienceCategoryFormSchema),
    defaultValues: experienceCategoryToForm(category),
  })
  useEffect(() => { if (open) { reset(experienceCategoryToForm(category)); setFormError('') } }, [open, category, reset])

  // new tab: the slug follows the name until it is typed in
  const labelField = register('label', { onChange: (e) => { if (isNew && !dirtyFields.slug) setValue('slug', slugify(e.target.value)) } })

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToExperienceCategory(v, isNew)
      if (category) await update.mutateAsync({ id: category.id, ...input })
      else await create.mutateAsync(input)
      toast.success(category ? 'Tab updated' : 'Tab added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, EXPERIENCE_CATEGORY_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={category ? `Edit ${category.label}` : 'Add tab'}
      description="A tab of the home page's “Every Experience” section. Its cards are the celebrations you file under it (Celebrations → Home page card)."
      footer={readOnly
        ? <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{category ? 'Save' : 'Add tab'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={SOFT_MODAL}>
        <fieldset disabled={readOnly} className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tab name" required hint="e.g. Sports & Fans" error={errors.label?.message}>
              {(f) => <Input {...f} maxLength={30} {...labelField} />}
            </FormField>
            <FormField label="Slug" required hint={isNew ? 'Cannot be changed later.' : 'Cannot be changed.'} error={errors.slug?.message}>
              {(f) => <Input {...f} maxLength={50} disabled={!isNew} {...register('slug')} />}
            </FormField>
          </div>
          <FormField label="Icon" required error={errors.icon?.message}>
            {() => <Controller control={control} name="icon" render={({ field }) => <IconPicker value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
          </FormField>
          <FormField label="Headline" required hint="Over the cards, e.g. Every match feels like the stadium" error={errors.headline?.message}>
            {(f) => <Input {...f} maxLength={80} {...register('headline')} />}
          </FormField>
          <FormField label="Sub-line" error={errors.subheading?.message}>
            {(f) => <Input {...f} maxLength={200} {...register('subheading')} />}
          </FormField>
          <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
            <FormField label="Fallback picture" hint="Shown when a card has no picture, or its picture fails to load." error={errors.image?.message}>
              {(f) => <Controller control={control} name="image" render={({ field }) => <ImageLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
            </FormField>
            <FormField label="Glow colour" required hint="The light behind the cards" error={errors.color?.message}>
              {(f) => <Controller control={control} name="color" render={({ field }) => <ColorField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
            </FormField>
          </div>
          <Controller control={control} name="isActive" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown on the website" description={`Off hides the tab${watch('label') ? ` “${watch('label')}”` : ''}; its celebrations stay as they are.`} />
          )} />
        </fieldset>
      </form>
    </Modal>
  )
}
