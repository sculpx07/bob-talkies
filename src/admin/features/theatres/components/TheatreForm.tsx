import { useEffect, useRef, useState } from 'react'
import { FORM_SKIN } from '@/admin/components/ui/pillStyles'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormField, FormSection, FullWidth, Input, MoneyInput, SegmentedControl, Select, Switch, TagInput, Textarea } from '@/admin/components/ui'
import { FACILITY_SUGGESTIONS, LOCATIONS, OCCASIONS, occasionLabel } from '@/admin/constants/catalog'
import { useOfferOptions } from '@/admin/features/offers/api'
import { useSettings } from '@/admin/features/settings/api'
import type { AdvanceMode } from '../types'
import { CharCount, SeoPreview } from '@/admin/components/ui/SeoPreview'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import { ColorField } from '@/admin/features/content/components/HomeFields'
import { applyServerErrors } from '@/admin/lib/forms'
import { slugify } from '@/admin/lib/utils/slugify'
import { THEATRE_FIELD_MAP, THEATRE_FORM_FIELDS, theatreFormSchema, type TheatreFormValues } from '../schema'

interface TheatreFormProps {
  defaultValues: TheatreFormValues
  /** slugs the theatre used before (edit only); their links still open it */
  previousSlugs?: string[]
  submitLabel: string
  /** throw to show errors; resolve to mark the form saved */
  onSubmit: (values: TheatreFormValues) => Promise<void>
  onCancel?: () => void
}

/** Create / edit form for a theatre. */
export function TheatreForm({ defaultValues, previousSlugs = [], submitLabel, onSubmit, onCancel }: TheatreFormProps) {
  const [formErrors, setFormErrors] = useState<string[]>([])
  const offers = useOfferOptions()
  const settings = useSettings()
  const generalPercent = settings.data?.pricing.advancePercent

  // Visual only: the action bar slides in once the form is edited or the end of the form is reached.
  const endRef = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)
  useEffect(() => {
    const el = endRef.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setAtEnd(entry.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const { register, control, handleSubmit, setError, reset, watch, formState: { errors, isSubmitting, isDirty } } =
    useForm<TheatreFormValues>({ resolver: zodResolver(theatreFormSchema), defaultValues })

  // keep the form in sync when the saved theatre changes (e.g. after saving)
  useEffect(() => { reset(defaultValues) }, [defaultValues, reset])

  const submit = handleSubmit(async (values) => {
    setFormErrors([])
    try {
      await onSubmit(values)
    } catch (err) {
      setFormErrors(applyServerErrors(err, setError, THEATRE_FORM_FIELDS, THEATRE_FIELD_MAP))
    }
  })

  const name = watch('name')
  const advanceMode = watch('advanceMode')
  const [capacityMin, capacityMax] = watch(['capacityMin', 'capacityMax'])
  // extra guests allowed = max - min: shown, never typed
  const extraAllowed = Number.isFinite(capacityMin) && Number.isFinite(capacityMax) ? Math.max(0, capacityMax - capacityMin) : null
  const [slug, tagline, description, seoTitle, seoDescription] = watch(['slug', 'tagline', 'description', 'seoTitle', 'seoDescription'])
  const path = `/theatres/${slug || slugify(name || '') || '…'}`
  const isEdit = Boolean(defaultValues.slug)
  const num = { valueAsNumber: true } as const

  return (
    <form onSubmit={submit} noValidate className={FORM_SKIN}>
      {formErrors.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formErrors.map((m) => <p key={m}>{m}</p>)}
        </div>
      )}

      <FormSection title="Basics" description="How the theatre appears on the website.">
        <FormField label="Name" required error={errors.name?.message}>
          {(f) => <Input {...f} placeholder="e.g. Delight" {...register('name')} />}
        </FormField>
        <FormField
          label="URL slug"
          hint={<>
            Website address: {path}
            {isEdit && <> · Changing it keeps the old link working.</>}
            {previousSlugs.length > 0 && <> Old links that still work: {previousSlugs.map((s) => `/theatres/${s}`).join(', ')}</>}
          </>}
          error={errors.slug?.message}
        >
          {(f) => <Input {...f} placeholder={slugify(name || '') || 'made from the name'} {...register('slug')} />}
        </FormField>
        <FullWidth>
          <FormField label="Tagline" error={errors.tagline?.message}>
            {(f) => <Input {...f} placeholder="e.g. Intimate magic for two" {...register('tagline')} />}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="Description" error={errors.description?.message}>
            {(f) => <Textarea {...f} rows={4} {...register('description')} />}
          </FormField>
        </FullWidth>
      </FormSection>

      <FormSection title="Capacity" description="The weekday / weekend price covers the minimum guests. Each guest above it, up to the maximum, pays the price per extra guest.">
        {/* the capacity fields are checked against each other, so changing one re-checks the others */}
        <FormField label="Minimum guests" required hint="The price covers this many" error={errors.capacityMin?.message}>
          {(f) => <Input {...f} type="number" min={1} {...register('capacityMin', { ...num, deps: ['capacityMax'] })} />}
        </FormField>
        <FormField label="Maximum guests" required hint="The most guests in one booking" error={errors.capacityMax?.message}>
          {(f) => <Input {...f} type="number" min={1} {...register('capacityMax', { ...num, deps: ['capacityMin'] })} />}
        </FormField>
        <FormField label="Extra guests allowed" hint="Maximum − minimum (set automatically)">
          {(f) => <Input {...f} type="number" value={extraAllowed ?? ''} readOnly disabled />}
        </FormField>
        <FormField label="Price per extra guest" required hint="Charged for each guest above the minimum. 0 = no extra charge" error={errors.extraGuestPrice?.message}>
          {(f) => <MoneyInput {...f} placeholder="200" {...register('extraGuestPrice', num)} />}
        </FormField>
      </FormSection>

      <FormSection title="Pricing" description="Per slot. Saturday and Sunday use the weekend price. A slot can override these.">
        <FormField label="Weekday price" required error={errors.weekdayPrice?.message}>
          {(f) => <MoneyInput {...f} placeholder="1199" {...register('weekdayPrice', num)} />}
        </FormField>
        <FormField label="Weekend price" required error={errors.weekendPrice?.message}>
          {(f) => <MoneyInput {...f} placeholder="1499" {...register('weekendPrice', num)} />}
        </FormField>
        <FormField label="Duration note" hint='Shown next to the price, e.g. "3 hr package"' error={errors.durationNote?.message}>
          {(f) => <Input {...f} {...register('durationNote')} />}
        </FormField>
        <FormField label="Highlighted offer" error={errors.currentOffer?.message}>
          {(f) => (
            <Select
              {...f}
              placeholder="None"
              disabled={offers.isLoading}
              options={(offers.data ?? []).map((o) => ({ value: o.code, label: `${o.code} — ${o.title}${o.status !== 'active' ? ` (${o.status})` : ''}` }))}
              {...register('currentOffer')}
            />
          )}
        </FormField>
      </FormSection>

      <FormSection title="Advance payment" description="What customers pay online to confirm a booking in this theatre. The rest is paid at the venue.">
        <FullWidth>
          <Controller control={control} name="advanceMode" render={({ field }) => (
            <SegmentedControl<AdvanceMode>
              label="Advance payment"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'default', label: 'Same as Settings' },
                { value: 'percent', label: 'Percentage' },
                { value: 'fixed', label: 'Fixed amount' },
              ]}
            />
          )} />
        </FullWidth>
        {advanceMode === 'default' && (
          <FullWidth>
            <p className="text-sm text-slate-600">
              Uses the general advance from Settings → Pricing{generalPercent ? <> (now <strong className="text-slate-900">{generalPercent}%</strong> of the booking total)</> : null}.
            </p>
          </FullWidth>
        )}
        {advanceMode === 'percent' && (
          <FormField label="Advance" required hint="Share of the booking total, including add-ons and GST" error={errors.advancePercent?.message}>
            {(f) => <Input {...f} type="number" min={1} max={100} trailing="%" placeholder="30" {...register('advancePercent', num)} />}
          </FormField>
        )}
        {advanceMode === 'fixed' && (
          <FormField label="Advance" required hint="Same amount for every booking. If a booking costs less, the whole total is the advance." error={errors.advanceAmount?.message}>
            {(f) => <MoneyInput {...f} placeholder="1000" {...register('advanceAmount', num)} />}
          </FormField>
        )}
      </FormSection>

      <FormSection title="Screen & sound">
        <FormField label="Screen size" error={errors.screenSize?.message}>
          {(f) => <Input {...f} placeholder="e.g. 133 inches" {...register('screenSize')} />}
        </FormField>
        <FormField label="Resolution" error={errors.resolution?.message}>
          {(f) => <Input {...f} placeholder="e.g. 4K" {...register('resolution')} />}
        </FormField>
        <FormField label="Sound system" error={errors.soundSystem?.message}>
          {(f) => <Input {...f} placeholder="e.g. 1000W Dolby Atmos" {...register('soundSystem')} />}
        </FormField>
        <FormField label="Seating" error={errors.seatingType?.message}>
          {(f) => <Input {...f} placeholder="e.g. Theatre Recliners + Sofa" {...register('seatingType')} />}
        </FormField>
        <FullWidth>
          <FormField label="Video URL" hint="Optional walkthrough video" error={errors.videoUrl?.message}>
            {(f) => <Input {...f} type="url" placeholder="https://" {...register('videoUrl')} />}
          </FormField>
        </FullWidth>
      </FormSection>

      <FormSection title="Features" description="Facilities and the occasions this theatre suits.">
        <FullWidth>
          <FormField label="Facilities" error={errors.facilities?.message}>
            {(f) => (
              <Controller control={control} name="facilities" render={({ field }) => (
                <TagInput {...f} value={field.value} onChange={field.onChange} suggestions={FACILITY_SUGGESTIONS} placeholder="Type a facility and press Enter" />
              )} />
            )}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="Suitable for" error={errors.suitableFor?.message}>
            {(f) => (
              <Controller control={control} name="suitableFor" render={({ field }) => (
                <TagInput
                  {...f}
                  value={field.value}
                  onChange={field.onChange}
                  suggestions={OCCASIONS.map((o) => o.label)}
                  normalize={slugify}
                  formatTag={occasionLabel}
                  placeholder="Type an occasion and press Enter"
                />
              )} />
            )}
          </FormField>
        </FullWidth>
      </FormSection>

      <FormSection title="Theme" description="The line and colour of this theatre's card on the landing page.">
        <FormField label="Theme name" hint="Empty hides the line" error={errors.theme?.name?.message}>
          {(f) => <Input {...f} placeholder="e.g. Heavenly Cloud Theme" {...register('theme.name')} />}
        </FormField>
        <FormField label="Emoji" error={errors.theme?.emoji?.message}>
          {(f) => <Input {...f} {...register('theme.emoji')} />}
        </FormField>
        <FormField label="Colour" error={errors.theme?.color?.message}>
          {(f) => <Controller control={control} name="theme.color" render={({ field }) => <ColorField {...f} value={field.value} onChange={field.onChange} />} />}
        </FormField>
      </FormSection>

      <FormSection title="SEO" description="How this theatre's page appears in Google and when shared. Leave empty to use the name, description and first picture.">
        <FullWidth>
          <FormField label="Page title" hint={<CharCount value={seoTitle} max={SEO_TITLE_MAX} />} error={errors.seoTitle?.message}>
            {(f) => <Input {...f} maxLength={SEO_TITLE_MAX} placeholder={`${name || 'Theatre'} | BOB Talkies - Private Theatre Hyderabad`} {...register('seoTitle')} />}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="Meta description" hint={<CharCount value={seoDescription} max={SEO_DESCRIPTION_MAX} />} error={errors.seoDescription?.message}>
            {(f) => <Textarea {...f} rows={2} maxLength={SEO_DESCRIPTION_MAX} {...register('seoDescription')} />}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="Share image (OG image)" hint="Optional full image URL. Empty = the first theatre picture." error={errors.ogImage?.message}>
            {(f) => <Input {...f} type="url" placeholder="https://" {...register('ogImage')} />}
          </FormField>
        </FullWidth>
        <FullWidth>
          <SeoPreview
            path={path}
            title={seoTitle}
            description={seoDescription}
            fallbackTitle={`${name || 'Theatre'} | BOB Talkies - Private Theatre Hyderabad`}
            fallbackDescription={(description || tagline || '').slice(0, SEO_DESCRIPTION_MAX)}
          />
        </FullWidth>
      </FormSection>

      <FormSection title="Display" description="Where and whether it is listed.">
        <FormField label="Branch" error={errors.locationId?.message}>
          {(f) => <Select {...f} options={LOCATIONS.map((l) => ({ value: l.id, label: l.name }))} {...register('locationId')} />}
        </FormField>
        <FormField label="Display order" hint="Lower numbers are listed first" error={errors.sortOrder?.message}>
          {(f) => <Input {...f} type="number" min={0} {...register('sortOrder', num)} />}
        </FormField>
        <FullWidth>
          <Controller control={control} name="isActive" render={({ field }) => (
            <Switch id="isActive" checked={field.value} onChange={field.onChange} label="Active" description="Inactive theatres are hidden from the website and cannot be booked." />
          )} />
        </FullWidth>
      </FormSection>

      <div
        aria-hidden={!(isDirty || isSubmitting || atEnd)}
        className={`sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur transition-all duration-300 ease-out sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 ${isDirty || isSubmitting || atEnd ? 'translate-y-0 opacity-100' : 'pointer-events-none invisible translate-y-4 opacity-0'}`}
      >
        {onCancel && <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>}
        <Button type="submit" loading={isSubmitting} disabled={!isDirty && !isSubmitting}>{submitLabel}</Button>
      </div>
      <div ref={endRef} aria-hidden="true" className="h-px" />
    </form>
  )
}
