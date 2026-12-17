import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, Input, Modal, Switch, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { slugify } from '@/admin/lib/utils/slugify'
import { galleryTabApi } from '../api'
import { GALLERY_TAB_FORM_FIELDS, formToGalleryTab, galleryTabFormSchema, galleryTabToForm, type GalleryTabFormValues } from '../schema'
import type { GalleryTab } from '../types'

/** Add or rename a tab of the website's Gallery page. */
export function GalleryTabFormModal({ open, onOpenChange, tab, readOnly }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  tab?: GalleryTab
  readOnly?: boolean
}) {
  const toast = useToast()
  const create = galleryTabApi.useCreate()
  const update = galleryTabApi.useUpdate()
  const [formError, setFormError] = useState('')
  const isNew = !tab

  const { register, control, handleSubmit, reset, setError, setValue, formState: { errors, isSubmitting, dirtyFields } } = useForm<GalleryTabFormValues>({
    resolver: zodResolver(galleryTabFormSchema),
    defaultValues: galleryTabToForm(tab),
  })
  useEffect(() => { if (open) { reset(galleryTabToForm(tab)); setFormError('') } }, [open, tab, reset])

  // new tab: the slug follows the name until it is typed in
  const labelField = register('label', { onChange: (e) => { if (isNew && !dirtyFields.slug) setValue('slug', slugify(e.target.value)) } })

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToGalleryTab(v, isNew)
      if (tab) await update.mutateAsync({ id: tab.id, ...input })
      else await create.mutateAsync(input)
      toast.success(tab ? 'Tab updated' : 'Tab added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, GALLERY_TAB_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={tab ? `Edit ${tab.label}` : 'Add tab'}
      description="A tab of the website's Gallery page. Renaming it keeps its photos."
      footer={readOnly
        ? <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{tab ? 'Save' : 'Add tab'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={SOFT_MODAL}>
        <fieldset disabled={readOnly} className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <FormField label="Tab name" required hint="As shown on the website, e.g. Cake Cutting" error={errors.label?.message}>
            {(f) => <Input {...f} maxLength={40} {...labelField} />}
          </FormField>
          <FormField label="Slug" required hint={isNew ? 'Cannot be changed later.' : 'Cannot be changed.'} error={errors.slug?.message}>
            {(f) => <Input {...f} maxLength={50} disabled={!isNew} {...register('slug')} />}
          </FormField>
          <Controller control={control} name="isActive" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown on the website" description="Off hides the tab and its photos; they are kept." />
          )} />
        </fieldset>
      </form>
    </Modal>
  )
}
