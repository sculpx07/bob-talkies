import { useEffect, useMemo, useRef, useState } from 'react'
import { FORM_SKIN, PILL_SECONDARY } from '@/admin/components/ui/pillStyles'
import { Controller, useFieldArray, useForm, type Control, type UseFormRegister, type FieldErrors, type UseFormSetValue } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from 'react-router-dom'
import { Copy, CopyPlus, ExternalLink, Eye, EyeOff, MoreHorizontal, Plus, Trash2, Upload } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Card, ConfirmDialog, ErrorState, FormField, FormSection, FullWidth, IconButton, Input, LoadingBlock, Menu, Select, Switch, TagInput, Textarea, useToast,
} from '@/admin/components/ui'
import { Can } from '@/admin/auth/guards'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { IMAGE_UPLOAD, OCCASIONS } from '@/admin/constants/catalog'
import { useDisclosure } from '@/admin/hooks/useDisclosure'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { formatDateTime } from '@/admin/lib/utils/date'
import { uploadCampaignImage, useCreateLandingPage, useDeleteLandingPage, useLandingPage, useSetLandingStatus, useUpdateLandingPage } from '../api'
import { LandingResultsCard } from '../components/LandingResultsCard'
import {
  LANDING_FORM_FIELDS, campaignLink, emptyLandingForm, emptyVariant, formToLandingInput, landingFieldMap, landingFormSchema, landingToForm, nextVariantKey, suggestSlug,
  type LandingFormValues,
} from '../schema'

const num = { valueAsNumber: true } as const
const CTA_OPTIONS = [
  { value: 'book', label: 'Start a booking' },
  { value: 'enquiry', label: 'Go to the enquiry form' },
  { value: 'whatsapp', label: 'Open WhatsApp' },
  { value: 'call', label: 'Call us' },
]

interface VariantProps {
  index: number
  control: Control<LandingFormValues>
  register: UseFormRegister<LandingFormValues>
  errors: FieldErrors<LandingFormValues>
  setValue: UseFormSetValue<LandingFormValues>
  readOnly: boolean
  /** share of visitors this version gets, in percent (null while it is off) */
  share: number | null
  versionKey: string
  image: string
  canRemove: boolean
  onRemove: () => void
  onDuplicate?: () => void
}

/** One version of the page. */
function VariantCard({ index, control, register, errors, setValue, readOnly, share, versionKey, image, canRemove, onRemove, onDuplicate }: VariantProps) {
  const toast = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const e = errors.variants?.[index]
  const path = `variants.${index}` as const

  async function onFile(file?: File) {
    if (!file) return
    if (!(IMAGE_UPLOAD.accept as readonly string[]).includes(file.type)) return toast.info('File skipped', 'Pick a JPG, PNG, WebP, AVIF or GIF picture.')
    if (file.size > IMAGE_UPLOAD.maxFileMb * 1024 * 1024) return toast.info('File skipped', `Pictures can be up to ${IMAGE_UPLOAD.maxFileMb} MB.`)
    setUploading(true)
    try {
      setValue(`${path}.image`, await uploadCampaignImage(file), { shouldDirty: true, shouldValidate: true })
    } catch (err) {
      toast.error('Upload failed', errorMessage(err))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <Card className="!rounded-[28px] !border-slate-100 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)] md:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="brand">Version {versionKey}</Badge>
          {share !== null ? <span className="text-sm text-slate-500">shown to about {share}% of visitors</span> : <span className="text-sm text-slate-500">switched off</span>}
        </div>
        {!readOnly && (
          <div className="flex items-center gap-2">
            {onDuplicate && <Button variant="secondary" size="sm" className="!rounded-full" leftIcon={<CopyPlus className="h-4 w-4" />} onClick={onDuplicate}>Copy as a new version</Button>}
            {canRemove && <IconButton label={`Remove version ${versionKey}`} onClick={onRemove}><Trash2 className="h-4 w-4" /></IconButton>}
          </div>
        )}
      </div>

      <fieldset disabled={readOnly} className="grid gap-4 sm:grid-cols-2">
        <FormField label="What is different in this version" hint="For the team only, e.g. Price in the headline" error={e?.label?.message}>
          {(f) => <Input {...f} {...register(`${path}.label`)} />}
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Share of visitors" hint="Compared with the other versions" error={e?.weight?.message}>
            {(f) => <Input {...f} type="number" min={0} max={100} {...register(`${path}.weight`, num)} />}
          </FormField>
          <div className="flex items-end pb-2">
            <Controller control={control} name={`${path}.isActive`} render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Switched on" />} />
          </div>
        </div>

        <FullWidth>
          <FormField label="Headline" required error={e?.headline?.message}>
            {(f) => <Input {...f} maxLength={140} placeholder="e.g. Celebrate your birthday in a private theatre" {...register(`${path}.headline`)} />}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="Line under the headline" error={e?.subheadline?.message}>
            {(f) => <Textarea {...f} rows={2} maxLength={300} {...register(`${path}.subheadline`)} />}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="Key points" hint="Type one point and press Enter (up to 8)" error={e?.bullets?.message}>
            {(f) => (
              <Controller control={control} name={`${path}.bullets`} render={({ field }) => (
                <TagInput id={f.id} invalid={f.invalid} describedBy={f.describedBy} value={field.value} onChange={field.onChange} max={8} placeholder="e.g. 4K screen with Dolby Atmos" />
              )} />
            )}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="More text" hint="Optional paragraph below the top of the page" error={e?.body?.message}>
            {(f) => <Textarea {...f} rows={3} maxLength={2000} {...register(`${path}.body`)} />}
          </FormField>
        </FullWidth>

        <FullWidth>
          <FormField label="Picture" hint="Upload one, or paste a link" error={e?.image?.message}>
            {(f) => (
              <div className="flex items-start gap-3">
                {image && <img src={image} alt="" className="h-16 w-24 shrink-0 rounded-lg border border-slate-200 object-cover" />}
                <div className="flex min-w-0 flex-1 gap-2">
                  <Input {...f} placeholder="https://…" {...register(`${path}.image`)} />
                  <input ref={fileInput} type="file" accept={IMAGE_UPLOAD.accept.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(ev) => onFile(ev.target.files?.[0])} />
                  <Button variant="secondary" loading={uploading} leftIcon={<Upload className="h-4 w-4" />} onClick={() => fileInput.current?.click()}>Upload</Button>
                </div>
              </div>
            )}
          </FormField>
        </FullWidth>
        <FullWidth>
          <FormField label="Video link" hint="Optional. A link to an .mp4 or .webm file, played in place of the picture" error={e?.videoUrl?.message}>
            {(f) => <Input {...f} placeholder="https://…" {...register(`${path}.videoUrl`)} />}
          </FormField>
        </FullWidth>

        <FormField label="Offer line" hint="Shown above the headline" error={e?.offerText?.message}>
          {(f) => <Input {...f} maxLength={200} placeholder="e.g. ₹500 off this week" {...register(`${path}.offerText`)} />}
        </FormField>
        <FormField label="Coupon code" hint="Optional. A code from Offers, shown for visitors to copy" error={e?.couponCode?.message}>
          {(f) => <Input {...f} className="font-mono uppercase" placeholder="e.g. BDAY500" {...register(`${path}.couponCode`)} />}
        </FormField>
        <FormField label="Button text" required error={e?.ctaLabel?.message}>
          {(f) => <Input {...f} maxLength={40} {...register(`${path}.ctaLabel`)} />}
        </FormField>
        <FormField label="The button will" required error={e?.ctaType?.message}>
          {(f) => <Select {...f} options={CTA_OPTIONS} {...register(`${path}.ctaType`)} />}
        </FormField>
      </fieldset>
    </Card>
  )
}

/** Create or edit a campaign landing page, its versions (A/B test), its link and its results. */
export default function LandingPageEditorPage() {
  const { id = '' } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const toast = useToast()
  const { can } = useAuth()
  const query = useLandingPage(id)
  const create = useCreateLandingPage()
  const update = useUpdateLandingPage(id)
  const setStatus = useSetLandingStatus()
  const remove = useDeleteLandingPage()
  const confirmDelete = useDisclosure()
  const [formErrors, setFormErrors] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  const page = query.data
  const readOnly = isNew ? !can(PERMISSIONS.CAMPAIGNS_CREATE) : !can(PERMISSIONS.CAMPAIGNS_EDIT)
  const defaults = useMemo(() => (page ? landingToForm(page) : emptyLandingForm()), [page])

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
  const { register, control, handleSubmit, reset, setError, setValue, watch, getValues, formState: { errors, isSubmitting, isDirty, dirtyFields } } =
    useForm<LandingFormValues>({ resolver: zodResolver(landingFormSchema), defaultValues: defaults })
  const versions = useFieldArray({ control, name: 'variants' })

  useEffect(() => { reset(defaults) }, [defaults, reset])

  const [name, slug, variants, utmSource, utmMedium, utmCampaign, utmContent] = watch(['name', 'slug', 'variants', 'utmSource', 'utmMedium', 'utmCampaign', 'utmContent'])

  // a new page takes its address from the name until the address is typed by hand
  useEffect(() => {
    if (isNew && !dirtyFields.slug) setValue('slug', suggestSlug(name ?? ''), { shouldValidate: Boolean(name) })
  }, [name]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeWeight = (variants ?? []).reduce((sum, v) => sum + (v.isActive ? Math.max(0, Number(v.weight) || 0) : 0), 0)
  const shareOf = (i: number) => {
    const v = variants?.[i]
    if (!v?.isActive || !activeWeight) return null
    return Math.round(((Math.max(0, Number(v.weight) || 0)) / activeWeight) * 100)
  }
  const link = campaignLink(window.location.origin, slug || 'your-page', { source: utmSource, medium: utmMedium, campaign: utmCampaign, content: utmContent })
  const freeKey = nextVariantKey((variants ?? []).map((v) => v.key))

  const submit = handleSubmit(async (values) => {
    setFormErrors([])
    try {
      const input = formToLandingInput(values)
      if (isNew) {
        const created = await create.mutateAsync(input)
        toast.success('Landing page created', 'It is a draft until you publish it.')
        navigate(`/campaigns/pages/${created.id}`, { replace: true })
      } else {
        await update.mutateAsync(input)
        toast.success('Changes saved')
      }
    } catch (err) {
      setFormErrors(applyServerErrors(err, setError, LANDING_FORM_FIELDS, landingFieldMap))
    }
  })

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.info('Could not copy', 'Select the link and copy it.')
    }
  }

  if (!isNew && query.isLoading) return <LoadingBlock />
  if (!isNew && (query.error || !page)) return <ErrorState error={query.error} retry={() => query.refetch()} title="Could not load this page" />

  const published = page?.status === 'published'

  return (
    <>
      <PageHeader
        title={isNew ? 'New landing page' : page!.name}
        back={{ to: '/campaigns', label: 'Campaigns' }}
        description={
          page ? (
            <span className="flex flex-wrap items-center gap-2">
              <Badge tone={published ? 'success' : 'neutral'} dot>{published ? 'Published' : 'Draft'}</Badge>
              <span className="font-mono text-xs">/lp/{page.slug}</span>
              <span className="text-slate-300">·</span>
              <span>Updated {formatDateTime(page.updatedAt)}</span>
            </span>
          ) : 'A page for one campaign. It is saved as a draft; visitors see it once you publish.'
        }
        actions={page && (
          <>
            {published && (
              <a href={`/lp/${page.slug}`} target="_blank" rel="noreferrer"><Button variant="secondary" leftIcon={<ExternalLink className="h-4 w-4" />}>View page</Button></a>
            )}
            <Can permission={PERMISSIONS.CAMPAIGNS_EDIT}>
              <Button
                variant={published ? 'secondary' : 'primary'}
                leftIcon={published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                loading={setStatus.isPending}
                disabled={isDirty}
                title={isDirty ? 'Save your changes first' : undefined}
                onClick={() => setStatus.mutate({ id: page.id, status: published ? 'draft' : 'published' }, {
                  onSuccess: () => toast.success(published ? 'Page unpublished' : 'Page published', published ? 'Visitors now see "page not found".' : `It is live at /lp/${page.slug}`),
                  onError: (err) => toast.error(published ? 'Could not unpublish' : 'Could not publish', errorMessage(err)),
                })}
              >
                {published ? 'Unpublish' : 'Publish'}
              </Button>
            </Can>
            <Can permission={PERMISSIONS.CAMPAIGNS_DELETE}>
              <Menu
                trigger={<IconButton label="More actions" variant="secondary"><MoreHorizontal className="h-4 w-4" /></IconButton>}
                items={[{ label: 'Delete page', icon: <Trash2 />, danger: true, onSelect: confirmDelete.open }]}
              />
            </Can>
          </>
        )}
      />

      <div className="space-y-6">
        {page && <LandingResultsCard pageId={page.id} />}

        <form onSubmit={submit} noValidate className={FORM_SKIN}>
          {formErrors.length > 0 && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formErrors.map((m) => <p key={m}>{m}</p>)}
            </div>
          )}

          <FormSection title="Page" description="The name is for the team. The address is where the page lives on the website.">
            <FormField label="Name" required error={errors.name?.message}>
              {(f) => <Input {...f} disabled={readOnly} placeholder="e.g. Birthday offer, December" {...register('name')} />}
            </FormField>
            <FormField label="Address" required hint={published ? 'Changing it breaks links already shared' : undefined} error={errors.slug?.message}>
              {(f) => <Input {...f} disabled={readOnly} leading="/lp/" className="font-mono" {...register('slug')} />}
            </FormField>
            <FormField label="Occasion" hint="Optional. Saved on enquiries from this page" error={errors.occasion?.message}>
              {(f) => <Select {...f} disabled={readOnly} placeholder="Any occasion" options={OCCASIONS.map((o) => ({ value: o.slug, label: o.label }))} {...register('occasion')} />}
            </FormField>
            <div className="flex items-end pb-2">
              <Controller control={control} name="showEnquiryForm" render={({ field }) => (
                <Switch checked={field.value} disabled={readOnly} onChange={field.onChange} label="Show an enquiry form" description="Name and mobile number; it arrives as a lead." />
              )} />
            </div>
          </FormSection>

          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Versions</h2>
                <p className="mt-0.5 text-sm text-slate-500">One version is a normal page. Add a second to test a headline, picture, offer or button against the first (A/B test).</p>
              </div>
              {!readOnly && freeKey && (
                <Button variant="secondary" className={PILL_SECONDARY} leftIcon={<Plus className="h-4 w-4" />} onClick={() => versions.append(emptyVariant(freeKey))}>Add version {freeKey}</Button>
              )}
            </div>
            {errors.variants?.message && <p role="alert" className="text-sm text-red-600">{errors.variants.message}</p>}
            {versions.fields.map((field, i) => (
              <VariantCard
                key={field.id}
                index={i}
                control={control}
                register={register}
                errors={errors}
                setValue={setValue}
                readOnly={readOnly}
                share={shareOf(i)}
                versionKey={variants?.[i]?.key ?? field.key}
                image={variants?.[i]?.image ?? ''}
                canRemove={versions.fields.length > 1}
                onRemove={() => versions.remove(i)}
                onDuplicate={freeKey ? () => versions.append(emptyVariant(freeKey, getValues(`variants.${i}`))) : undefined}
              />
            ))}
          </div>

          <FormSection title="Campaign link" description="Use this link in the ad, so visits, enquiries and bookings are counted under this campaign. Lowercase, no spaces.">
            <FormField label="Source" hint="Where the ad runs, e.g. google, meta, instagram" error={errors.utmSource?.message}>
              {(f) => <Input {...f} disabled={readOnly} placeholder="google" {...register('utmSource')} />}
            </FormField>
            <FormField label="Medium" hint="The kind of traffic, e.g. cpc, paid_social, influencer, qr" error={errors.utmMedium?.message}>
              {(f) => <Input {...f} disabled={readOnly} placeholder="cpc" {...register('utmMedium')} />}
            </FormField>
            <FormField label="Campaign" hint="e.g. birthday_dec_2026" error={errors.utmCampaign?.message}>
              {(f) => <Input {...f} disabled={readOnly} placeholder="birthday_dec_2026" {...register('utmCampaign')} />}
            </FormField>
            <FormField label="Content" hint="Optional: the ad or creative, e.g. video_a" error={errors.utmContent?.message}>
              {(f) => <Input {...f} disabled={readOnly} {...register('utmContent')} />}
            </FormField>
            <FullWidth>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-1.5 text-xs font-medium text-slate-500">Link to use in the ad</p>
                <div className="flex items-start gap-2">
                  <code className="min-w-0 flex-1 break-all text-sm text-slate-800">{link}</code>
                  <Button variant="secondary" size="sm" leftIcon={<Copy className="h-4 w-4" />} onClick={copyLink}>{copied ? 'Copied' : 'Copy'}</Button>
                </div>
                {!utmSource && <p className="mt-2 text-xs text-amber-700">Add at least a source, or visits from this link are counted as direct.</p>}
              </div>
            </FullWidth>
          </FormSection>

          <FormSection title="Search and sharing" description="Optional. The title and description shown when the link is shared. Campaign pages are kept out of search engines.">
            <FullWidth>
              <FormField label="Title" error={errors.seoTitle?.message}>{(f) => <Input {...f} disabled={readOnly} maxLength={120} {...register('seoTitle')} />}</FormField>
            </FullWidth>
            <FullWidth>
              <FormField label="Description" error={errors.seoDescription?.message}>{(f) => <Textarea {...f} disabled={readOnly} rows={2} maxLength={300} {...register('seoDescription')} />}</FormField>
            </FullWidth>
          </FormSection>

          {!readOnly && (
            <div
              aria-hidden={!(isDirty || isSubmitting || atEnd)}
              className={`sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur transition-all duration-300 ease-out sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 ${isDirty || isSubmitting || atEnd ? 'translate-y-0 opacity-100' : 'pointer-events-none invisible translate-y-4 opacity-0'}`}
            >
              <Button variant="secondary" onClick={() => navigate('/campaigns')} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" loading={isSubmitting} disabled={!isDirty && !isSubmitting}>{isNew ? 'Create page' : 'Save changes'}</Button>
            </div>
          )}
          <div ref={endRef} aria-hidden="true" className="h-px" />
        </form>
      </div>

      {page && (
        <ConfirmDialog
          open={confirmDelete.isOpen}
          onOpenChange={confirmDelete.setOpen}
          title={`Delete ${page.name}?`}
          description="The page stops working for visitors. Its past results stay on the enquiries and bookings it produced."
          confirmLabel="Delete page"
          tone="danger"
          loading={remove.isPending}
          onConfirm={() => remove.mutate(page.id, {
            onSuccess: () => { toast.success('Landing page deleted'); navigate('/campaigns', { replace: true }) },
            onError: (err) => { confirmDelete.close(); toast.error('Could not delete', errorMessage(err)) },
          })}
        />
      )}
    </>
  )
}
