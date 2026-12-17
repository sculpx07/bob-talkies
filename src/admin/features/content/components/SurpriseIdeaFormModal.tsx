import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, Input, Modal, Switch, Textarea, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { slugify } from '@/admin/lib/utils/slugify'
import { surpriseIdeaApi } from '../api'
import { SURPRISE_IDEA_FORM_FIELDS, formToSurpriseIdea, surpriseIdeaFormSchema, surpriseIdeaToForm, type SurpriseIdeaFormValues } from '../schema'
import type { SurpriseIdea } from '../types'
import { ColorField, VideoLinkField } from './HomeFields'
import { ImageLinkField } from './ImageLinkField'

/** Add or edit a personalised surprise: a home carousel card and / or a /personalise page scene. */
export function SurpriseIdeaFormModal({ open, onOpenChange, idea, readOnly }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  idea?: SurpriseIdea
  readOnly?: boolean
}) {
  const toast = useToast()
  const create = surpriseIdeaApi.useCreate()
  const update = surpriseIdeaApi.useUpdate()
  const [formError, setFormError] = useState('')
  const isNew = !idea

  const { register, control, handleSubmit, reset, setError, setValue, watch, formState: { errors, isSubmitting, dirtyFields } } = useForm<SurpriseIdeaFormValues>({
    resolver: zodResolver(surpriseIdeaFormSchema),
    defaultValues: surpriseIdeaToForm(idea),
  })
  useEffect(() => { if (open) { reset(surpriseIdeaToForm(idea)); setFormError('') } }, [open, idea, reset])

  const titleField = register('title', { onChange: (e) => { if (isNew && !dirtyFields.slug) setValue('slug', slugify(e.target.value)) } })
  const [slug, showOnPage] = watch(['slug', 'showOnPage'])

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToSurpriseIdea(v, isNew)
      if (idea) await update.mutateAsync({ id: idea.id, ...input })
      else await create.mutateAsync(input)
      toast.success(idea ? 'Surprise idea updated' : 'Surprise idea added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, SURPRISE_IDEA_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={idea ? `Edit ${idea.title}` : 'Add surprise idea'}
      description="A card in the home page's “Personalise Your Surprise” carousel and a scene on the /personalise page."
      footer={readOnly
        ? <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{idea ? 'Save' : 'Add idea'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={SOFT_MODAL}>
        <fieldset disabled={readOnly} className="space-y-5">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_12rem]">
            <FormField label="Title" required hint="e.g. Video Wishes" error={errors.title?.message}>{(f) => <Input {...f} maxLength={50} {...titleField} />}</FormField>
            <FormField label="Slug" required hint={isNew ? `Link: /personalise#${slug || '…'}. Cannot be changed later.` : `Link: /personalise#${slug}`} error={errors.slug?.message}>
              {(f) => <Input {...f} maxLength={50} disabled={!isNew} {...register('slug')} />}
            </FormField>
            <FormField label="Colour" required error={errors.color?.message}>
              {(f) => <Controller control={control} name="color" render={({ field }) => <ColorField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
            </FormField>
          </div>

          <div className="flex flex-wrap gap-6 rounded-lg bg-slate-50 px-4 py-3">
            <Controller control={control} name="isActive" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="On the website" description="Off hides it everywhere." />
            )} />
            <Controller control={control} name="showOnHome" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Home page carousel" />
            )} />
            <Controller control={control} name="showOnPage" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="/personalise page" />
            )} />
          </div>
          {errors.showOnHome?.message && <p role="alert" className="text-xs text-red-600">{errors.showOnHome.message}</p>}

          <h3 className="border-b border-slate-100 pb-1 text-sm font-semibold text-slate-900">Home page card</h3>
          <FormField label="Picture" required hint="Upload one, or paste a link. Tall (portrait) pictures fit the card best." error={errors.image?.message}>
            {(f) => <Controller control={control} name="image" render={({ field }) => <ImageLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} previewClassName="h-20 w-16" />} />}
          </FormField>
          <FormField label="Text" hint="Under the title, e.g. Collect messages from friends and family anywhere in the world." error={errors.description?.message}>
            {(f) => <Textarea {...f} rows={2} maxLength={200} {...register('description')} />}
          </FormField>

          <h3 className="border-b border-slate-100 pb-1 text-sm font-semibold text-slate-900">/personalise page{!showOnPage && <span className="ml-2 font-normal text-slate-500">(not shown there now)</span>}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tagline" hint="e.g. Everyone. Even Those Far Away." error={errors.tagline?.message}>{(f) => <Input {...f} maxLength={80} {...register('tagline')} />}</FormField>
            <FormField label="Words on the screen" hint='e.g. "Surprise Messages Just for You"' error={errors.screenLabel?.message}>{(f) => <Input {...f} maxLength={100} {...register('screenLabel')} />}</FormField>
          </div>
          <FormField label="Page picture" hint="Empty = the home card picture. Also the video's cover." error={errors.pageImage?.message}>
            {(f) => <Controller control={control} name="pageImage" render={({ field }) => <ImageLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
          </FormField>
          <FormField label="Sample video" hint="Played when a visitor opens the idea. MP4 works everywhere; keep it short (under 1 minute) so it loads fast on phones." error={errors.video?.message}>
            {(f) => <Controller control={control} name="video" render={({ field }) => <VideoLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
          </FormField>
        </fieldset>
      </form>
    </Modal>
  )
}
