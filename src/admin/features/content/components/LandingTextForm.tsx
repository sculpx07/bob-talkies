import { useEffect, useState, type ReactNode } from 'react'
import { Controller, useForm, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Card, ErrorState, FormField, Input, LoadingBlock, Switch, Textarea, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { useLandingContent, useUpdateLandingContent } from '../api'
import { LANDING_FORM_FIELDS, formToLanding, landingFormSchema, landingToForm, type LandingFormValues } from '../landingSchema'
import { VideoLinkField } from './HomeFields'
import { ImageLinkField } from './ImageLinkField'

type Path = FieldPath<LandingFormValues>

/** Every text, video and phone number of the landing website, section by section in page order. */
export function LandingTextForm({ readOnly }: { readOnly?: boolean }) {
  const toast = useToast()
  const query = useLandingContent()
  const save = useUpdateLandingContent()
  const [formError, setFormError] = useState('')

  const { register, control, handleSubmit, reset, setError, getFieldState, formState } = useForm<LandingFormValues>({
    resolver: zodResolver(landingFormSchema),
  })
  const { isSubmitting, isDirty } = formState
  useEffect(() => { if (query.data) reset(landingToForm(query.data)) }, [query.data, reset])

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      reset(landingToForm(await save.mutateAsync(formToLanding(v))))
      toast.success('Landing page saved')
    } catch (err) {
      setFormError(applyServerErrors(err, setError, LANDING_FORM_FIELDS).join(' '))
    }
  })

  if (query.isLoading) return <LoadingBlock />
  if (query.error) return <ErrorState error={query.error} retry={() => query.refetch()} />

  const errorOf = (name: Path) => getFieldState(name, formState).error?.message
  const text = (name: Path, label: string, hint?: string, required?: boolean) => (
    <FormField label={label} hint={hint} required={required} error={errorOf(name)}>{(f) => <Input {...f} {...register(name)} />}</FormField>
  )
  const area = (name: Path, label: string, hint?: string, rows = 2) => (
    <FormField label={label} hint={hint} error={errorOf(name)}>{(f) => <Textarea {...f} rows={rows} {...register(name)} />}</FormField>
  )
  const shown = (name: 'vibeHall.enabled' | 'reviews.enabled') => (
    <Controller control={control} name={name} render={({ field }) => (
      <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown" />
    )} />
  )
  const video = (name: 'hero.video' | 'vibeHall.video') => (
    <FormField label="Video" hint="Empty = the video built into the landing page. Short, small files load faster on phones." error={errorOf(name)}>
      {(f) => <Controller control={control} name={name} render={({ field }) => <VideoLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
    </FormField>
  )

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={readOnly} className="space-y-6">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <Section title="Phone and WhatsApp" note="Only for the landing page. Leave a number empty to use the one in Settings → Contact. The address and social links always come from there.">
          <Row>
            {text('contact.phone', 'Phone number', 'Call buttons, e.g. +91 87905 64989')}
            {text('contact.whatsappNumber', 'WhatsApp number', 'With the country code')}
            {text('contact.city', 'Place in the top bar', undefined, true)}
          </Row>
        </Section>

        <Section title="Top of the page">
          <Row>
            {text('hero.eyebrow', 'Small line above')}
            {text('hero.title', 'Title', undefined, true)}
            {text('hero.titleHighlight', 'Gold words', 'After the title')}
          </Row>
          {area('hero.subtitle', 'Text under the title')}
          <div className="grid gap-4 lg:grid-cols-2">
            {video('hero.video')}
            <FormField label="Picture while the video loads" hint="Empty = the built-in picture" error={errorOf('hero.poster')}>
              {(f) => <Controller control={control} name="hero.poster" render={({ field }) => <ImageLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
            </FormField>
          </div>
        </Section>

        <Section title="Enquiry form" note="Every enquiry is saved in Leads. The event list is the celebrations shown on the landing page.">
          <Row>
            {text('enquiry.eyebrow', 'Small line above')}
            {text('enquiry.title', 'Title', undefined, true)}
            {text('enquiry.titleHighlight', 'Gold words', 'After the title')}
          </Row>
          {text('enquiry.note', 'Line under the button')}
        </Section>

        <Section title="Vibe Hall" action={shown('vibeHall.enabled')}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {text('vibeHall.eyebrow', 'Small line above')}
            {text('vibeHall.title', 'Title', undefined, true)}
            {text('vibeHall.titleHighlight', 'Green words')}
            {text('vibeHall.titleEnd', 'Words after them')}
          </div>
          {area('vibeHall.text', 'Text', undefined, 3)}
          <Row>
            {area('vibeHall.specs', 'Tags', 'One per line, up to 6', 4)}
            {text('vibeHall.badge', 'Green label on the video')}
            {text('vibeHall.badgeNote', 'Label next to it')}
          </Row>
          {video('vibeHall.video')}
        </Section>

        <Section title="Theatres" note="Names, photos, guests and themes come from Theatres.">
          <Row>
            {text('theatres.title', 'Title', undefined, true)}
            {text('theatres.titleHighlight', 'Gold words', 'After the title')}
            {text('theatres.buttonText', 'Button under the list', undefined, true)}
          </Row>
          {text('theatres.subtitle', 'Text under the title')}
        </Section>

        <Section title="Celebrations" note="The cards are the Celebrations switched on for the landing page.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {text('celebrations.eyebrow', 'Small line above')}
            {text('celebrations.title', 'Title', undefined, true)}
            {text('celebrations.titleHighlight', 'Coloured words')}
            {text('celebrations.titleEnd', 'Words after them')}
          </div>
        </Section>

        <Section title="How it works">
          <Row>
            {text('steps.eyebrow', 'Small line above')}
            {text('steps.title', 'Title', undefined, true)}
            {text('steps.titleHighlight', 'Coloured words', 'After the title')}
          </Row>
          <Row>
            {([0, 1, 2] as const).map((i) => (
              <div key={i} className="space-y-3 rounded-lg border border-slate-200 p-4">
                {text(`steps.items.${i}.title`, `Step ${i + 1}`, undefined, true)}
                {area(`steps.items.${i}.text`, 'Text')}
              </div>
            ))}
          </Row>
        </Section>

        <Section title="Google reviews" note="The rating and reviews come live from Google." action={shown('reviews.enabled')}>
          <div className="grid gap-4 sm:grid-cols-2">
            {text('reviews.title', 'Title', undefined, true)}
            {text('reviews.titleHighlight', 'Coloured words', 'After the title')}
          </div>
        </Section>

        <Section title="Booking banner at the end">
          <Row>
            {text('cta.badge', 'Badge', 'Between the stars')}
            {text('cta.title', 'Title', undefined, true)}
            {text('cta.titleHighlight', 'Coloured words', 'After the title')}
          </Row>
          <div className="grid gap-4 sm:grid-cols-2">
            {area('cta.text', 'Text', undefined, 3)}
            {area('cta.points', 'Points', 'One per line, up to 3', 3)}
          </div>
        </Section>

        <Section title="Footer">{area('footer.text', 'Text under the logo')}</Section>

        {!readOnly && (
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white/90 py-3 backdrop-blur">
            <Button variant="secondary" disabled={!isDirty || isSubmitting} onClick={() => query.data && reset(landingToForm(query.data))}>Undo changes</Button>
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save</Button>
          </div>
        )}
      </fieldset>
    </form>
  )
}

function Section({ title, note, action, children }: { title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">{title}</h3>
          {note && <p className="text-sm text-slate-500">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  )
}

const Row = ({ children }: { children: ReactNode }) => <div className="grid gap-4 sm:grid-cols-3">{children}</div>
