import { useEffect, useState, type ReactNode } from 'react'
import { Controller, useForm, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Card, ErrorState, FormField, Input, LoadingBlock, Switch, Textarea, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { useLandingContent, useUpdateLandingContent } from '../api'
import { LANDING_FORM_FIELDS, MAX_POPUP_DELAY_SECONDS, formToLanding, landingFormSchema, landingToForm, type LandingFormValues } from '../landingSchema'
import { VideoLinkField } from './HomeFields'
import { ImageLinkField } from './ImageLinkField'

type Path = FieldPath<LandingFormValues>

/** Every text, picture, video and phone number of the landing website, section by section in page order. */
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
  const shown = (name: 'vibeHall.enabled' | 'reviews.enabled' | 'popup.enabled') => (
    <Controller control={control} name={name} render={({ field }) => (
      <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown" />
    )} />
  )
  const picture = (name: 'branding.logo' | 'hero.poster', label: string, hint: string) => (
    <FormField label={label} hint={hint} error={errorOf(name)}>
      {(f) => <Controller control={control} name={name} render={({ field }) => <ImageLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} />} />}
    </FormField>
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

        <Section title="Logo, menu and booking buttons" note="The menu links are in the top bar and the footer. The two booking buttons are used all over the page.">
          {picture('branding.logo', 'Logo', 'Empty = the built-in logo. A PNG or WebP with a transparent background looks best.')}
          <Row>
            {text('nav.theatres', 'Menu: Theatres', 'Empty = not shown')}
            {text('nav.celebrations', 'Menu: Celebrations', 'Empty = not shown')}
            {text('nav.steps', 'Menu: How it works', 'Empty = not shown')}
          </Row>
          <Pair>
            {text('buttons.whatsapp', 'WhatsApp button', undefined, true)}
            {text('buttons.call', 'Call button', undefined, true)}
          </Pair>
        </Section>

        <Section title="WhatsApp messages" note="What each WhatsApp button writes for the visitor. {name} becomes the theatre or celebration they picked.">
          <Pair>
            {area('messages.book', 'Booking buttons')}
            {area('messages.general', 'Round WhatsApp button and footer')}
            {area('messages.theatre', 'A theatre', 'Use {name} for the theatre')}
            {area('messages.allTheatres', 'Button under the theatres')}
            {area('messages.celebration', 'A celebration', 'Use {name} for the celebration')}
            {area('messages.enquiry', 'Enquiry form, first line', 'The details they filled in follow')}
            {area('messages.vibeHall', 'Vibe Hall')}
            {area('messages.vibeHallGroup', 'Vibe Hall, group events')}
          </Pair>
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
            {picture('hero.poster', 'Picture while the video loads', 'Empty = the built-in picture')}
          </div>
        </Section>

        <Section title="Enquiry form" note="Every enquiry is saved in Leads. The event list is the celebrations shown on the landing page.">
          <Row>
            {text('enquiry.eyebrow', 'Small line above')}
            {text('enquiry.title', 'Title', undefined, true)}
            {text('enquiry.titleHighlight', 'Gold words', 'After the title')}
          </Row>
          {text('enquiry.note', 'Line under the button')}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {text('form.nameLabel', 'Name field', undefined, true)}
            {text('form.namePlaceholder', 'Example in it', undefined, true)}
            {text('form.phoneLabel', 'Phone field', undefined, true)}
            {text('form.phonePlaceholder', 'Example in it', undefined, true)}
            {text('form.emailLabel', 'Email field', undefined, true)}
            {text('form.emailPlaceholder', 'Example in it', undefined, true)}
            {text('form.eventLabel', 'Event field', undefined, true)}
            {text('form.eventPlaceholder', 'Before one is picked', undefined, true)}
            {text('form.otherEvent', 'Last choice of the events', undefined, true)}
            {text('form.dateLabel', 'Date field', undefined, true)}
            {text('form.buttonText', 'Send button', undefined, true)}
          </div>
          <Pair>
            {area('form.countryCodes', 'Country codes', 'One per line; the first is chosen at the start', 4)}
            {area('form.consentText', 'WhatsApp tick box')}
            {area('form.successText', 'After sending')}
            {area('form.failureText', 'When it could not be saved')}
          </Pair>
        </Section>

        <Section title="Enquiry pop-up" note="Opens the enquiry form by itself, once per visit, until the visitor has sent an enquiry." action={shown('popup.enabled')}>
          <Row>
            <FormField label="Seconds before it opens" required error={errorOf('popup.delaySeconds')}>
              {(f) => <Input {...f} type="number" min={0} max={MAX_POPUP_DELAY_SECONDS} {...register('popup.delaySeconds', { valueAsNumber: true })} />}
            </FormField>
          </Row>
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
          {text('vibeHall.groupButtonText', 'Group events button', undefined, true)}
          {video('vibeHall.video')}
        </Section>

        <Section title="Theatres" note="Names, photos, guests and themes come from Theatres.">
          <Row>
            {text('theatres.title', 'Title', undefined, true)}
            {text('theatres.titleHighlight', 'Gold words', 'After the title')}
            {text('theatres.buttonText', 'Button under the list', undefined, true)}
          </Row>
          <Pair>
            {text('theatres.subtitle', 'Text under the title')}
            {text('theatres.guestsLabel', 'Word after the guests', 'e.g. 2–4 Guests', true)}
          </Pair>
        </Section>

        <Section title="Celebrations" note="The cards are the Celebrations switched on for the landing page.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {text('celebrations.eyebrow', 'Small line above')}
            {text('celebrations.title', 'Title', undefined, true)}
            {text('celebrations.titleHighlight', 'Coloured words')}
            {text('celebrations.titleEnd', 'Words after them')}
          </div>
          {text('celebrations.buttonText', 'Button on each card', '{name} becomes the celebration', true)}
        </Section>

        <Section title="How it works">
          <Row>
            {text('steps.eyebrow', 'Small line above')}
            {text('steps.title', 'Title', undefined, true)}
            {text('steps.titleHighlight', 'Coloured words', 'After the title')}
          </Row>
          {text('steps.stepLabel', 'Word before the number', 'e.g. Step 1', true)}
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
          <Row>
            {text('reviews.title', 'Title', undefined, true)}
            {text('reviews.titleHighlight', 'Coloured words', 'After the title')}
            {text('reviews.buttonText', 'Button under the reviews', undefined, true)}
          </Row>
        </Section>

        <Section title="Booking banner at the end">
          <Row>
            {text('cta.badge', 'Badge', 'Between the stars')}
            {text('cta.title', 'Title', undefined, true)}
            {text('cta.titleHighlight', 'Coloured words', 'After the title')}
          </Row>
          <Pair>
            {area('cta.text', 'Text', undefined, 3)}
            {area('cta.points', 'Points', 'One per line, up to 3', 3)}
          </Pair>
        </Section>

        <Section title="Footer">
          {area('footer.text', 'Text under the logo')}
          <Pair>
            {text('footer.menuTitle', 'Title of the links', undefined, true)}
            {text('footer.contactTitle', 'Title of the contact details', undefined, true)}
            {text('footer.whatsappText', 'WhatsApp link', undefined, true)}
            {text('footer.copyright', 'Copyright line', 'After © and the year', true)}
          </Pair>
        </Section>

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

const Pair = ({ children }: { children: ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>

const Row = ({ children }: { children: ReactNode }) => <div className="grid gap-4 sm:grid-cols-3">{children}</div>
