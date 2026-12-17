import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, Input, Modal, Switch, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { reelApi } from '../api'
import { REEL_FORM_FIELDS, formToReel, reelFormSchema, reelToForm, type ReelFormValues } from '../schema'
import type { InstagramReel } from '../types'
import { ImageLinkField } from './ImageLinkField'

/** Add or edit a card of the home page's Instagram reels strip. */
export function ReelFormModal({ open, onOpenChange, reel, readOnly }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  reel?: InstagramReel
  readOnly?: boolean
}) {
  const toast = useToast()
  const create = reelApi.useCreate()
  const update = reelApi.useUpdate()
  const [formError, setFormError] = useState('')

  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<ReelFormValues>({
    resolver: zodResolver(reelFormSchema),
    defaultValues: reelToForm(reel),
  })
  useEffect(() => { if (open) { reset(reelToForm(reel)); setFormError('') } }, [open, reel, reset])

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToReel(v)
      if (reel) await update.mutateAsync({ id: reel.id, ...input })
      else await create.mutateAsync(input)
      toast.success(reel ? 'Reel updated' : 'Reel added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, REEL_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={reel ? 'Edit reel' : 'Add reel'}
      description="A card in the home page's “Watch Our Reels” strip."
      footer={readOnly
        ? <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{reel ? 'Save' : 'Add reel'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={SOFT_MODAL}>
        <fieldset disabled={readOnly} className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <FormField label="Caption" required hint="Shown on the card, e.g. Surprise Birthday" error={errors.title?.message}>
            {(f) => <Input {...f} maxLength={60} {...register('title')} />}
          </FormField>
          <FormField label="Cover picture" required hint="Upload one, or paste a link. Portrait (4:5) pictures fit best." error={errors.image?.message}>
            {(f) => (
              <Controller control={control} name="image" render={({ field }) => (
                <ImageLinkField {...f} value={field.value} onChange={(url) => field.onChange(url)} disabled={readOnly} previewClassName="h-20 w-16" />
              )} />
            )}
          </FormField>
          <FormField label="Reel link" hint="The reel on Instagram, e.g. https://www.instagram.com/reel/…  Empty = the @bob_talkies reels page." error={errors.url?.message}>
            {(f) => <Input {...f} placeholder="https://www.instagram.com/reel/…" {...register('url')} />}
          </FormField>
          <Controller control={control} name="isActive" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown on the website" />
          )} />
        </fieldset>
      </form>
    </Modal>
  )
}
