import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { Button, ChipGroup, FormField, IconButton, Input, Modal, SegmentedControl, Select, Switch, Textarea, useToast } from '@/admin/components/ui'
import { useTheatreOptions } from '@/admin/features/theatres/api'
import { CharCount, SeoPreview } from '@/admin/components/ui/SeoPreview'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import { applyServerErrors } from '@/admin/lib/forms'
import { slugify } from '@/admin/lib/utils/slugify'
import { celebrationApi, experienceCategoryApi } from '../api'
import { IconPicker } from './HomeFields'
import { CELEBRATION_FORM_FIELDS, celebrationFormSchema, celebrationToForm, formToCelebration, type CelebrationFormValues } from '../schema'
import type { Celebration, OccasionKind } from '../types'
import { ImageLinkField } from './ImageLinkField'
import { suggestNameFields } from '../nameFields'

/** Add or edit a celebration: its menu item and its page on the website. */
export function CelebrationFormModal({ open, onOpenChange, celebration, readOnly, kind = 'celebration' }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  celebration?: Celebration
  readOnly?: boolean
  /** a new one's type (the admin tab it is added from) */
  kind?: OccasionKind
}) {
  const toast = useToast()
  const create = celebrationApi.useCreate()
  const update = celebrationApi.useUpdate()
  const theatres = useTheatreOptions()
  const categories = experienceCategoryApi.useList()
  const [formError, setFormError] = useState('')
  const isNew = !celebration

  const { register, control, handleSubmit, reset, setError, setValue, getValues, watch, formState: { errors, isSubmitting, dirtyFields } } = useForm<CelebrationFormValues>({
    resolver: zodResolver(celebrationFormSchema),
    defaultValues: celebrationToForm(celebration, kind),
  })
  const faqs = useFieldArray({ control, name: 'faqs' })
  useEffect(() => { if (open) { reset(celebrationToForm(celebration, kind)); setFormError('') } }, [open, celebration, kind, reset])

  // new celebration: the names to ask follow the kind of event (two for a couple, the bride ...)
  // until they are typed in
  const suggestNames = (nextSlug: string, nextLabel: string) => {
    if (isNew && !dirtyFields.nameFields) setValue('nameFields', suggestNameFields(nextSlug, nextLabel).join('\n'))
  }
  // new celebration: the slug follows the label until it is typed in
  const labelField = register('label', {
    onChange: (e) => {
      const nextSlug = isNew && !dirtyFields.slug ? slugify(e.target.value) : getValues('slug')
      if (isNew && !dirtyFields.slug) setValue('slug', nextSlug)
      suggestNames(nextSlug, e.target.value)
    },
  })
  const slugField = register('slug', { onChange: (e) => suggestNames(e.target.value, getValues('label')) })

  const [slug, label, description, seoTitle, seoDescription, experienceCategory, subheading, chosenKind, featured] =
    watch(['slug', 'label', 'description', 'seoTitle', 'seoDescription', 'experienceCategory', 'subheading', 'kind', 'featured'])
  const isEntertainment = chosenKind === 'entertainment'
  // its page on the website follows its type
  const section = isEntertainment ? 'entertainment' : 'celebrations'
  const noun = isEntertainment ? 'Entertainment' : 'Celebration'

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToCelebration(v, isNew)
      if (celebration) await update.mutateAsync({ id: celebration.id, ...input })
      else await create.mutateAsync(input as Parameters<typeof create.mutateAsync>[0])
      toast.success(celebration ? `${noun} updated` : `${noun} added`)
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, CELEBRATION_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={celebration ? `Edit ${celebration.label}` : `Add ${noun.toLowerCase()}`}
      description={`Shown in the website's ${isEntertainment ? 'Entertainment' : 'Celebrations'} menu, on its own page and as a booking occasion.`}
      footer={readOnly
        ? <Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Close</Button>
        : <><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{celebration ? 'Save' : `Add ${noun.toLowerCase()}`}</Button></>}
    >
      <form onSubmit={submit} noValidate className={SOFT_MODAL}>
        <fieldset disabled={readOnly} className="space-y-5">
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

          <Controller control={control} name="kind" render={({ field }) => (
            <div className="space-y-1.5">
              <SegmentedControl
                label="Type"
                value={field.value}
                onChange={field.onChange}
                options={[{ value: 'celebration', label: 'Celebration' }, { value: 'entertainment', label: 'Entertainment' }]}
              />
              <p className="text-xs text-slate-500">
                {isEntertainment
                  ? 'Listed in the Entertainment menu and page, e.g. movie premieres, match screenings, karaoke.'
                  : 'Listed in the Celebrations menu and page, e.g. birthdays, anniversaries, proposals.'}
                {!isNew && ' Changing it moves the page; old links lead to the new one.'}
              </p>
            </div>
          )} />

          <div className="grid gap-4 sm:grid-cols-[6rem_1fr_1fr]">
            <FormField label="Emoji" hint="Menu icon" error={errors.emoji?.message}>{(f) => <Input {...f} className="!px-2 text-center text-lg" maxLength={16} placeholder="🎂" {...register('emoji')} />}</FormField>
            <FormField label="Menu label" required hint="e.g. Birthday Parties" error={errors.label?.message}>{(f) => <Input {...f} maxLength={40} {...labelField} />}</FormField>
            <FormField
              label="Slug"
              required
              hint={isNew ? `Page link: /${section}/${watch('slug') || '…'}. Cannot be changed later.` : `Page link: /${section}/${slug}. Used by bookings, so it cannot be changed.`}
              error={errors.slug?.message}
            >
              {(f) => <Input {...f} maxLength={50} disabled={!isNew} {...slugField} />}
            </FormField>
          </div>

          <div className="flex flex-wrap gap-6 rounded-lg bg-slate-50 px-4 py-3">
            <Controller control={control} name="isActive" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="On the website" description="Off hides it everywhere: menu, page and booking." />
            )} />
            <Controller control={control} name="showInMenu" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="In the Celebrations menu" description="Off keeps the page and booking choice." />
            )} />
            {chosenKind === 'celebration' && (
              <Controller control={control} name="showOnLanding" render={({ field }) => (
                <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="On the landing page" description="A card there, and a choice in its enquiry form." />
              )} />
            )}
          </div>

          <h3 className="border-b border-slate-100 pb-1 text-sm font-semibold text-slate-900">Page</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Heading" required error={errors.heading?.message}>{(f) => <Input {...f} maxLength={100} {...register('heading')} />}</FormField>
            <FormField label="Sub-heading" error={errors.subheading?.message}>{(f) => <Input {...f} maxLength={200} {...register('subheading')} />}</FormField>
          </div>
          <FormField label="Description" error={errors.description?.message}>{(f) => <Textarea {...f} rows={4} maxLength={2000} {...register('description')} />}</FormField>
          <FormField label="Top picture" hint="Upload one, or paste a link. Wide pictures work best." error={errors.heroImage?.message}>
            {(f) => (
              <Controller control={control} name="heroImage" render={({ field }) => (
                <ImageLinkField {...f} value={field.value} onChange={(url) => field.onChange(url)} disabled={readOnly} />
              )} />
            )}
          </FormField>
          <FormField label="Highlights" hint="One per line, up to 12" error={errors.features?.message}>
            {(f) => <Textarea {...f} rows={4} {...register('features')} />}
          </FormField>
          <FormField
            label="Names to ask when booking"
            hint="One per line, up to 4. For a new celebration this fills in from its name: two for couple events (anniversary, date, engagement…), Bride and Groom for weddings, the bride, the birthday person… Change it if needed. Each name is up to 8 letters. Leave empty to ask no names."
            error={errors.nameFields?.message}
          >
            {(f) => <Textarea {...f} rows={3} placeholder="Birthday person" {...register('nameFields')} />}
          </FormField>
          <Controller control={control} name="nameRequired" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Names required" description="Off lets customers skip the names and still book. The boxes then show (optional)." />
          )} />
          <FormField label="Suggested theatres" hint="Shown on the page in this order. None picked = all theatres are listed." error={errors.theatres?.message}>
            {() => (
              <Controller control={control} name="theatres" render={({ field }) => (
                <ChipGroup label="Suggested theatres" value={field.value} onChange={field.onChange} options={(theatres.data ?? []).map((t) => ({ value: t.id, label: t.isActive ? t.name : `${t.name} (inactive)` }))} />
              )} />
            )}
          </FormField>

          {/* home page cards are Entertainment items only (the Celebrations menu never shares items with the home tabs) */}
          {chosenKind === 'entertainment' && (<>
          <div className="border-b border-slate-100 pb-1">
            <h3 className="text-sm font-semibold text-slate-900">Home page card</h3>
            <p className="text-xs text-slate-500">A card in the home page's “Every Experience” section, under the tab you pick. Its “Book” button books this item.</p>
          </div>
          <FormField label="Tab" hint="No tab = no card on the home page. Cards in a tab follow this list's order." error={errors.experienceCategory?.message}>
            {(f) => (
              <Select
                {...f}
                placeholder="No card on the home page"
                options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.isActive ? c.label : `${c.label} (hidden)` }))}
                {...register('experienceCategory')}
              />
            )}
          </FormField>
          {experienceCategory && (
            <>
              <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
                <FormField label="Card text" hint="Empty = the sub-heading" error={errors.cardText?.message}>
                  {(f) => <Input {...f} maxLength={160} placeholder={subheading || 'e.g. Balloons, cake and a movie of your choice.'} {...register('cardText')} />}
                </FormField>
                <FormField label="Tag" hint='Optional, e.g. "Most booked"' error={errors.cardTag?.message}>
                  {(f) => <Input {...f} maxLength={24} {...register('cardTag')} />}
                </FormField>
              </div>
              <FormField label="Card picture" hint="Empty = the top picture. Tall (portrait) pictures fit the card best." error={errors.cardImage?.message}>
                {(f) => (
                  <Controller control={control} name="cardImage" render={({ field }) => (
                    <ImageLinkField {...f} value={field.value} onChange={(url) => field.onChange(url)} disabled={readOnly} previewClassName="h-20 w-16" />
                  )} />
                )}
              </FormField>
              <FormField label="Card icon" error={errors.cardIcon?.message}>
                {() => (
                  <Controller control={control} name="cardIcon" render={({ field }) => (
                    <IconPicker value={field.value} onChange={field.onChange} disabled={readOnly} allowNone noneLabel="Tab's icon" />
                  )} />
                )}
              </FormField>
            </>
          )}
          <Controller control={control} name="featured" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="In the “Choose an experience” grid" description="The big photo grid on the home page: up to 4 items, in this list's order." />
          )} />
          {featured && (
            <FormField label="Grid picture" hint="Empty = the card picture, else the top picture. The first item's card is tall; landscape pictures suit the others." error={errors.featureImage?.message}>
              {(f) => (
                <Controller control={control} name="featureImage" render={({ field }) => (
                  <ImageLinkField {...f} value={field.value} onChange={(url) => field.onChange(url)} disabled={readOnly} previewClassName="h-16 w-24" />
                )} />
              )}
            </FormField>
          )}
          </>)}

          <div className="border-b border-slate-100 pb-1">
            <h3 className="text-sm font-semibold text-slate-900">SEO</h3>
            <p className="text-xs text-slate-500">How this page appears in Google. Leave empty to use the label and description.</p>
          </div>
          <FormField label="Page title" hint={<CharCount value={seoTitle} max={SEO_TITLE_MAX} />} error={errors.seoTitle?.message}>
            {(f) => <Input {...f} maxLength={SEO_TITLE_MAX} placeholder={`Book for ${label || 'this celebration'} in Hyderabad | BOB Talkies`} {...register('seoTitle')} />}
          </FormField>
          <FormField label="Meta description" hint={<CharCount value={seoDescription} max={SEO_DESCRIPTION_MAX} />} error={errors.seoDescription?.message}>
            {(f) => <Textarea {...f} rows={2} maxLength={SEO_DESCRIPTION_MAX} {...register('seoDescription')} />}
          </FormField>
          <SeoPreview
            path={`/${section}/${slug || '…'}`}
            title={seoTitle}
            description={seoDescription}
            fallbackTitle={`Book for ${label || 'this celebration'} in Hyderabad | BOB Talkies`}
            fallbackDescription={(description ?? '').slice(0, SEO_DESCRIPTION_MAX)}
          />

          <div className="flex items-center justify-between border-b border-slate-100 pb-1">
            <h3 className="text-sm font-semibold text-slate-900">Questions &amp; answers</h3>
            {!readOnly && faqs.fields.length < 15 && (
              <Button variant="ghost" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => faqs.append({ question: '', answer: '' })}>Add question</Button>
            )}
          </div>
          {errors.faqs?.message && <p role="alert" className="text-xs text-red-600">{errors.faqs.message}</p>}
          {faqs.fields.length === 0 && <p className="text-sm text-slate-500">No questions on this page.</p>}
          <div className="space-y-3">
            {faqs.fields.map((item, i) => (
              <div key={item.id} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_auto]">
                <div className="space-y-3">
                  <FormField label={`Question ${i + 1}`} error={errors.faqs?.[i]?.question?.message}>{(f) => <Input {...f} maxLength={200} {...register(`faqs.${i}.question`)} />}</FormField>
                  <FormField label="Answer" error={errors.faqs?.[i]?.answer?.message}>{(f) => <Textarea {...f} rows={2} maxLength={1000} {...register(`faqs.${i}.answer`)} />}</FormField>
                </div>
                {!readOnly && <IconButton label={`Remove question ${i + 1}`} onClick={() => faqs.remove(i)}><Trash2 className="h-4 w-4" /></IconButton>}
              </div>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
