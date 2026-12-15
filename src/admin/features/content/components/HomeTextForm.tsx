import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CARD_FIELDS } from '@/admin/components/ui/FormSection'
import { Button, Card, ErrorState, FormField, Input, LoadingBlock, Switch, Textarea, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { useHomeContent, useUpdateHomeContent } from '../api'
import { homeContentFormSchema, homeContentToForm, type HomeContentFormValues } from '../schema'

const FIELDS = ['experiences', 'personalise', 'moments', 'picker']

/** Headings, banner and buttons of the home page's sections, and a switch for each section. */
export function HomeTextForm({ readOnly }: { readOnly?: boolean }) {
  const toast = useToast()
  const query = useHomeContent()
  const save = useUpdateHomeContent()
  const [formError, setFormError] = useState('')

  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting, isDirty } } = useForm<HomeContentFormValues>({
    resolver: zodResolver(homeContentFormSchema),
  })
  useEffect(() => { if (query.data) reset(homeContentToForm(query.data)) }, [query.data, reset])

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      reset(homeContentToForm(await save.mutateAsync(v)))
      toast.success('Home page text saved')
    } catch (err) {
      setFormError(applyServerErrors(err, setError, FIELDS).join(' '))
    }
  })

  if (query.isLoading) return <LoadingBlock />
  if (query.error) return <ErrorState error={query.error} retry={() => query.refetch()} />

  const e = errors.experiences
  const p = errors.personalise
  const m = errors.moments
  const g = errors.picker

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={readOnly} className="space-y-6">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <Card className={`space-y-6 rounded-[28px] border-0 p-6 sm:p-8 ${CARD_FIELDS}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-5 dark:border-white/[0.06]">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">“Every Experience” section</h3>
              <p className="text-sm text-slate-500">The tabs and cards come from the Experience tabs and Celebrations.</p>
            </div>
            <Controller control={control} name="experiences.enabled" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown" />
            )} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Small line above" hint="Script font, e.g. Every Experience" error={e?.eyebrow?.message}>{(f) => <Input {...f} maxLength={40} {...register('experiences.eyebrow')} />}</FormField>
            <FormField label="Title" required error={e?.title?.message}>{(f) => <Input {...f} maxLength={80} {...register('experiences.title')} />}</FormField>
            <FormField label="Coloured words" hint="After the title" error={e?.titleHighlight?.message}>{(f) => <Input {...f} maxLength={60} {...register('experiences.titleHighlight')} />}</FormField>
          </div>
          <FormField label="Text under the title" error={e?.subtitle?.message}>{(f) => <Textarea {...f} rows={2} maxLength={300} {...register('experiences.subtitle')} />}</FormField>

          <div className="space-y-5 rounded-2xl bg-amber-50/60 p-5 dark:bg-amber-400/[0.06] [&_.field]:!bg-white dark:[&_.field]:!bg-[#181e34]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-white">Gold banner under the cards</h4>
                <p className="text-xs text-slate-500">The gift-box pill, e.g. “Add-on experience · Personalise Your Surprise”.</p>
              </div>
              <Controller control={control} name="experiences.banner.enabled" render={({ field }) => (
                <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown" />
              )} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Small line" error={e?.banner?.eyebrow?.message}>{(f) => <Input {...f} maxLength={40} {...register('experiences.banner.eyebrow')} />}</FormField>
              <FormField label="Title" required error={e?.banner?.title?.message}>{(f) => <Input {...f} maxLength={80} {...register('experiences.banner.title')} />}</FormField>
              <FormField label="Gold words" hint="After the title" error={e?.banner?.titleHighlight?.message}>{(f) => <Input {...f} maxLength={60} {...register('experiences.banner.titleHighlight')} />}</FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_16rem]">
              <FormField label="Text" error={e?.banner?.text?.message}>{(f) => <Input {...f} maxLength={300} {...register('experiences.banner.text')} />}</FormField>
              <FormField label="Opens" required hint="A page, e.g. /personalise" error={e?.banner?.link?.message}>{(f) => <Input {...f} {...register('experiences.banner.link')} />}</FormField>
            </div>
          </div>
        </Card>

        <Card className={`space-y-6 rounded-[28px] border-0 p-6 sm:p-8 ${CARD_FIELDS}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-5 dark:border-white/[0.06]">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">“Personalise Your Surprise” section</h3>
              <p className="text-sm text-slate-500">The cards come from Surprise ideas shown on the home page.</p>
            </div>
            <Controller control={control} name="personalise.enabled" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown" />
            )} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
            <FormField label="Small line above" error={p?.eyebrow?.message}>{(f) => <Input {...f} maxLength={40} {...register('personalise.eyebrow')} />}</FormField>
            <FormField label="Title" required error={p?.title?.message}>{(f) => <Input {...f} maxLength={80} {...register('personalise.title')} />}</FormField>
          </div>
          <FormField label="Text under the title" error={p?.subtitle?.message}>{(f) => <Textarea {...f} rows={2} maxLength={300} {...register('personalise.subtitle')} />}</FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Button" required hint="Top right" error={p?.buttonText?.message}>{(f) => <Input {...f} maxLength={40} {...register('personalise.buttonText')} />}</FormField>
            <FormField label="Button opens" required error={p?.buttonLink?.message}>{(f) => <Input {...f} {...register('personalise.buttonLink')} />}</FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Box under the cards" hint="Empty hides the box" error={p?.ideaPrompt?.message}>{(f) => <Input {...f} maxLength={80} {...register('personalise.ideaPrompt')} />}</FormField>
            <FormField label="Box link text" error={p?.ideaLinkText?.message}>{(f) => <Input {...f} maxLength={40} {...register('personalise.ideaLinkText')} />}</FormField>
            <FormField label="Box opens" required error={p?.ideaLink?.message}>{(f) => <Input {...f} {...register('personalise.ideaLink')} />}</FormField>
          </div>
        </Card>

        <Card className={`space-y-6 rounded-[28px] border-0 p-6 sm:p-8 ${CARD_FIELDS}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-5 dark:border-white/[0.06]">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">“Real Moments, Real Memories” strip</h3>
              <p className="text-sm text-slate-500">The photos come from Recent celebrations.</p>
            </div>
            <Controller control={control} name="moments.enabled" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown" />
            )} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Script line" hint="e.g. Real Moments, Real Memories" error={m?.eyebrow?.message}>{(f) => <Input {...f} maxLength={40} {...register('moments.eyebrow')} />}</FormField>
            <FormField label="Small capitals after it" hint="e.g. Recent Celebrations. Empty hides it." error={m?.label?.message}>{(f) => <Input {...f} maxLength={40} {...register('moments.label')} />}</FormField>
          </div>
        </Card>

        <Card className={`space-y-6 rounded-[28px] border-0 p-6 sm:p-8 ${CARD_FIELDS}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-5 dark:border-white/[0.06]">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">“Choose an experience” grid</h3>
              <p className="text-sm text-slate-500">Its cards are the Entertainment items switched on for the grid (up to 4, in list order).</p>
            </div>
            <Controller control={control} name="picker.enabled" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} disabled={readOnly} label="Shown" />
            )} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
            <FormField label="Small line above" hint="Script font" error={g?.eyebrow?.message}>{(f) => <Input {...f} maxLength={40} {...register('picker.eyebrow')} />}</FormField>
            <FormField label="Title" required hint="e.g. Not just a theatre," error={g?.title?.message}>{(f) => <Input {...f} maxLength={80} {...register('picker.title')} />}</FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Gold words" hint="After the title, e.g. your occasion" error={g?.titleHighlight?.message}>{(f) => <Input {...f} maxLength={60} {...register('picker.titleHighlight')} />}</FormField>
            <FormField label="Words after them" hint="e.g. made special" error={g?.titleEnd?.message}>{(f) => <Input {...f} maxLength={60} {...register('picker.titleEnd')} />}</FormField>
          </div>
          <FormField label="Text beside the title" error={g?.subtitle?.message}>{(f) => <Textarea {...f} rows={2} maxLength={300} {...register('picker.subtitle')} />}</FormField>
        </Card>

        {!readOnly && (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={!isDirty || isSubmitting} onClick={() => query.data && reset(homeContentToForm(query.data))}>Undo changes</Button>
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save</Button>
          </div>
        )}
      </fieldset>
    </form>
  )
}
