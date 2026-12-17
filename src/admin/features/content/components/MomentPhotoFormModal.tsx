import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, Input, Modal, Switch, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { momentPhotoApi } from '../api'
import { MOMENT_PHOTO_FORM_FIELDS, formToMomentPhoto, momentPhotoFormSchema, momentPhotoToForm, type MomentPhotoFormValues } from '../schema'
import type { MomentPhoto } from '../types'
import { ImageLinkField } from './ImageLinkField'

/** Add or edit a photo of the home page's "Real Moments, Real Memories" strip. */
export function MomentPhotoFormModal({ open, onOpenChange, photo, readOnly }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  photo?: MomentPhoto
  readOnly?: boolean
}) {
  const toast = useToast()
  const create = momentPhotoApi.useCreate()
  const update = momentPhotoApi.useUpdate()
  const [formError, setFormError] = useState('')

  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<MomentPhotoFormValues>({
    resolver: zodResolver(momentPhotoFormSchema),
    defaultValues: momentPhotoToForm(photo),
  })
  useEffect(() => { if (open) { reset(momentPhotoToForm(photo)); setFormError('') } }, [open, photo, reset])

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToMomentPhoto(v)
      if (photo) await update.mutateAsync({ id: photo.id, ...input })
      else await create.mutateAsync(input)
      toast.success(photo ? 'Photo updated' : 'Photo added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, MOMENT_PHOTO_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={photo ? 'Edit photo' : 'Add photo'}
      description="A photo in the home page's “Real Moments, Real Memories” strip. Real photos from your celebrations work best."
      footer={readOnly
        ? <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{photo ? 'Save' : 'Add photo'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={SOFT_MODAL}>
        <fieldset disabled={readOnly} className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <FormField label="Photo" required hint="Upload one, or paste a link. Landscape photos fit the strip best." error={errors.image?.message}>
            {(f) => (
              <Controller control={control} name="image" render={({ field }) => (
                <ImageLinkField {...f} value={field.value} onChange={(url) => field.onChange(url)} disabled={readOnly} previewClassName="h-16 w-24" />
              )} />
            )}
          </FormField>
          <FormField label="Caption" required hint="Shown on the photo, e.g. 5th Birthday" error={errors.caption?.message}>
            {(f) => <Input {...f} maxLength={60} {...register('caption')} />}
          </FormField>
          <Controller control={control} name="isActive" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown on the website" />
          )} />
        </fieldset>
      </form>
    </Modal>
  )
}
