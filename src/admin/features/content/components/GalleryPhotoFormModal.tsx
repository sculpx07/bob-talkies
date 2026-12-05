import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, Input, Modal, Select, Switch, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { galleryApi } from '../api'
import { GALLERY_FORM_FIELDS, formToGallery, galleryFormSchema, galleryToForm, type GalleryFormValues } from '../schema'
import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryPhoto } from '../types'
import { ImageLinkField } from './ImageLinkField'

/** Add or edit a photo of the website's Gallery page. */
export function GalleryPhotoFormModal({ open, onOpenChange, photo, category, readOnly }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  photo?: GalleryPhoto
  /** tab a new photo starts in */
  category?: GalleryCategory
  readOnly?: boolean
}) {
  const toast = useToast()
  const create = galleryApi.useCreate()
  const update = galleryApi.useUpdate()
  const [formError, setFormError] = useState('')

  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<GalleryFormValues>({
    resolver: zodResolver(galleryFormSchema),
    defaultValues: galleryToForm(photo, category),
  })
  useEffect(() => { if (open) { reset(galleryToForm(photo, category)); setFormError('') } }, [open, photo, category, reset])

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
        ? <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={isSubmitting}>{photo ? 'Save' : 'Add photo'}</Button></>}
    >
      <form onSubmit={submit} noValidate>
        <fieldset disabled={readOnly} className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <FormField label="Photo" required hint="Upload one, or paste a link. Square or landscape photos fit the gallery best." error={errors.image?.message}>
            {(f) => (
              <Controller control={control} name="image" render={({ field }) => (
                <ImageLinkField {...f} value={field.value} onChange={(url) => field.onChange(url)} disabled={readOnly} previewClassName="h-24 w-24" />
              )} />
            )}
          </FormField>
          <FormField label="Tab" required hint="Where the photo appears on the Gallery page" error={errors.category?.message}>
            {(f) => <Select {...f} options={GALLERY_CATEGORIES.map((c) => ({ value: c, label: c }))} {...register('category')} />}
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
