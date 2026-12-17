import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, Input, Modal, Select, Switch, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { galleryApi, galleryTabApi } from '../api'
import { GALLERY_FORM_FIELDS, formToGallery, galleryFormSchema, galleryToForm, type GalleryFormValues } from '../schema'
import type { GalleryPhoto } from '../types'
import { ImageLinkField } from './ImageLinkField'

/** Add or edit a photo of the website's Gallery page. */
export function GalleryPhotoFormModal({ open, onOpenChange, photo, tab, readOnly }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  photo?: GalleryPhoto
  /** id of the tab a new photo starts in */
  tab?: string
  readOnly?: boolean
}) {
  const toast = useToast()
  const create = galleryApi.useCreate()
  const update = galleryApi.useUpdate()
  const tabs = galleryTabApi.useList()
  const [formError, setFormError] = useState('')

  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<GalleryFormValues>({
    resolver: zodResolver(galleryFormSchema),
    defaultValues: galleryToForm(photo, tab),
  })
  useEffect(() => { if (open) { reset(galleryToForm(photo, tab)); setFormError('') } }, [open, photo, tab, reset])

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToGallery(v)
      if (photo) await update.mutateAsync({ id: photo.id, ...input })
      else await create.mutateAsync(input)
      toast.success(photo ? 'Photo updated' : 'Photo added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, GALLERY_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={photo ? 'Edit photo' : 'Add photo'}
      description="A photo on the website's Gallery page. Real photos from your theatres work best."
      footer={readOnly
        ? <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{photo ? 'Save' : 'Add photo'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={SOFT_MODAL}>
        <fieldset disabled={readOnly} className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <FormField label="Photo" required hint="Upload one, or paste a link. Square or landscape photos fit the gallery best." error={errors.image?.message}>
            {(f) => (
              <Controller control={control} name="image" render={({ field }) => (
                <ImageLinkField {...f} value={field.value} onChange={(url) => field.onChange(url)} disabled={readOnly} previewClassName="h-24 w-24" />
              )} />
            )}
          </FormField>
          <FormField label="Tab" required hint="Where the photo appears on the Gallery page" error={errors.tab?.message}>
            {(f) => (
              <Select
                {...f}
                placeholder="Pick a tab"
                options={(tabs.data ?? []).map((t) => ({ value: t.id, label: t.isActive ? t.label : `${t.label} (hidden)` }))}
                {...register('tab')}
              />
            )}
          </FormField>
          <FormField label="Description" required hint="What is in the photo, e.g. Birthday decoration in The Delight. Read out by screen readers and used by Google." error={errors.alt?.message}>
            {(f) => <Input {...f} maxLength={150} {...register('alt')} />}
          </FormField>
          <Controller control={control} name="isActive" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown on the website" />
          )} />
        </fieldset>
      </form>
    </Modal>
  )
}
